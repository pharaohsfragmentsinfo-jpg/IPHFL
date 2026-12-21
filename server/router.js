// All backend endpoints, framework-agnostic: handle(req, res) works with both
// Vercel serverless functions (api/[...path].js) and the local Vite dev server.
import crypto from 'node:crypto';
import { getStore } from './store.js';
import {
  config, signToken, verifyToken, safeEqual, rateLimit, HttpError, clientIp, readBody,
  sendJson, bearer, cleanString, normTeamKey, normEmail, isEmail,
} from './lib.js';
import { publicItems, getQuestion, isCorrect, describeEntry, QUESTION_IDS } from './questions.js';

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function getSiteOrigin(req) {
  if (process.env.PUBLIC_SITE_URL) return process.env.PUBLIC_SITE_URL.replace(/\/+$/, '');
  const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const host = (req.headers['x-forwarded-host'] || req.headers.host || 'localhost:5173').split(',')[0].trim();
  return `${proto}://${host}`;
}

// ─── Exam window ────────────────────────────────────────────────────────────
async function getStartTime() {
  const store = await getStore();
  const cfg = await store.get('exam_config', 'main');
  return cfg?.startTime ? new Date(cfg.startTime) : null;
}

function windowStatus(start) {
  if (!start) return 'not_started';
  const now = Date.now();
  if (now < start.getTime()) return 'not_started';
  if (now > start.getTime() + config.examMinutes() * 60000) return 'closed';
  return 'open';
}

async function requireOpenWindow() {
  const status = windowStatus(await getStartTime());
  if (status === 'not_started') throw new HttpError(403, 'The exam has not started yet.');
  if (status === 'closed') throw new HttpError(403, 'The exam window has closed.');
}

// ─── Auth guards ────────────────────────────────────────────────────────────
function requireRole(req, role) {
  const payload = verifyToken(bearer(req));
  if (!payload || payload.role !== role) throw new HttpError(401, 'Please sign in again.');
  return payload;
}

// ─── Local dev convenience: seed one demo team so login works immediately ───
let seeded = false;
async function seedIfNeeded(store) {
  if (seeded || store.kind !== 'file') return;
  seeded = true;
  const teams = await store.list('teams');
  if (teams.length) return;
  await store.set('teams', encodeURIComponent('demo team'), {
    team_name: 'Demo Team',
    team_key: 'demo team',
    emails: ['demo@example.com'],
  });
  console.log('[server] Seeded demo team  ->  team name: "Demo Team"   email: demo@example.com');
}

// ─── Handlers ───────────────────────────────────────────────────────────────
const routes = {};
const route = (method, p, fn) => { routes[`${method} ${p}`] = fn; };

// Public: exam window info (the login page shows a countdown).
route('GET', '/exam-config', async () => {
  const start = await getStartTime();
  return {
    startTime: start ? start.toISOString() : null,
    durationMinutes: config.examMinutes(),
    serverNow: new Date().toISOString(),
  };
});

route('POST', '/login', async (req) => {
  const ip = clientIp(req);
  if (!rateLimit(`login:${ip}`, 10, 15 * 60000)) throw new HttpError(429, 'Too many attempts. Please try again later.');
  const body = await readBody(req);
  const teamName = cleanString(body.teamName);
  const email = normEmail(body.email);
  if (!teamName) throw new HttpError(400, 'Please enter your team name.');
  if (!email) throw new HttpError(400, 'Please enter your email.');

  const status = windowStatus(await getStartTime());
  if (status === 'not_started') throw new HttpError(403, 'The exam has not started yet. Please wait for the start time to be announced.');
  if (status === 'closed') throw new HttpError(403, 'The exam login window has closed. No further entries are accepted.');

  const store = await getStore();
  const teamKey = normTeamKey(teamName);
  const team = await store.get('teams', encodeURIComponent(teamKey));
  // One generic message so the form can't be used to discover team names or emails.
  if (!team || !Array.isArray(team.emails) || !team.emails.includes(email)) {
    throw new HttpError(401, 'Team name or email is incorrect.');
  }
  if (team.status === 'pending') {
    throw new HttpError(403, 'Your team is still pending. Please check your email and confirm your attendance to activate your team.');
  }
  if (team.status === 'declined') {
    throw new HttpError(403, 'This team declined attendance and is not active for the competition.');
  }
  const session = { team_name: team.team_name, team_key: teamKey };
  return { token: signToken({ role: 'team', ...session }), team: session };
});

// ─── Team registration & email confirmation (Make.com webhook) ──────────────
route('POST', '/register', async (req) => {
  const ip = clientIp(req);
  if (!rateLimit(`register:${ip}`, 10, 15 * 60000)) {
    throw new HttpError(429, 'Too many registration attempts. Please try again later.');
  }
  const body = await readBody(req);
  const teamName = cleanString(body.teamName, 100);
  const teamPassword = typeof body.teamPassword === 'string' ? body.teamPassword : '';
  const membersRaw = Array.isArray(body.members) ? body.members : [];

  if (!teamName) throw new HttpError(400, 'Please enter your team name.');
  if (teamPassword.length < 8) throw new HttpError(400, 'Password must be at least 8 characters.');
  if (membersRaw.length < 2 || membersRaw.length > 5) {
    throw new HttpError(400, 'The team must have 2 to 5 members.');
  }

  const seenEmails = new Set();
  const members = membersRaw.map((m, idx) => {
    const fullName = cleanString(m?.fullName, 100);
    const email = normEmail(m?.email);
    const grade = cleanString(m?.grade, 40);
    if (!fullName) throw new HttpError(400, `Member ${idx + 1} full name is required.`);
    if (!isEmail(email)) throw new HttpError(400, `Member ${idx + 1} email is invalid.`);
    if (seenEmails.has(email)) throw new HttpError(400, 'Each team member must have a unique email.');
    seenEmails.add(email);
    return {
      fullName,
      email,
      grade,
      participatedBefore: Boolean(m?.participatedBefore),
      role: idx === 0 ? 'team_leader' : 'member',
    };
  });

  const store = await getStore();
  const teamKey = normTeamKey(teamName);
  const docId = encodeURIComponent(teamKey);
  const existing = await store.get('teams', docId);
  if (existing) throw new HttpError(409, 'A team with this name is already registered.');

  const leader = members[0];
  const confirmationToken = crypto.randomBytes(24).toString('hex');
  const createdAt = new Date().toISOString();
  const siteOrigin = getSiteOrigin(req);
  const confirmYesUrl = `${siteOrigin}/confirm-team?token=${confirmationToken}&response=yes`;
  const confirmNoUrl = `${siteOrigin}/confirm-team?token=${confirmationToken}&response=no`;

  const teamDoc = {
    team_name: teamName,
    team_key: teamKey,
    password_hash: hashPassword(teamPassword),
    emails: members.map((m) => m.email),
    members,
    leader_name: leader.fullName,
    leader_email: leader.email,
    status: 'pending',
    competition_assigned: false,
    confirmation_token: confirmationToken,
    created_at: createdAt,
  };

  await store.set('teams', docId, teamDoc);
  await store.set('registrations', docId, {
    team_name: teamName,
    team_key: teamKey,
    members_count: members.length,
    members,
    leader_name: leader.fullName,
    leader_email: leader.email,
    status: 'pending',
    competition_assigned: false,
    confirmation_token: confirmationToken,
    submitted_at: createdAt,
  });

  let webhookSent = false;
  const webhookUrl = process.env.MAKE_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      const r = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'team_registered',
          teamName,
          teamKey,
          status: 'pending',
          membersCount: members.length,
          leaderName: leader.fullName,
          leaderEmail: leader.email,
          members,
          confirmationToken,
          confirmYesUrl,
          confirmNoUrl,
          createdAt,
        }),
      });
      webhookSent = r.ok;
    } catch (err) {
      console.error('[server] Make webhook failed:', err?.message || err);
    }
  }

  return {
    success: true,
    status: 'pending',
    teamName,
    leaderEmail: leader.email,
    leaderName: leader.fullName,
    webhookSent,
  };
});

async function handleTeamConfirmation(token, responseRaw) {
  const cleanToken = cleanString(token, 128);
  const response = cleanString(responseRaw, 10).toLowerCase() === 'no' ? 'no' : 'yes';
  if (!cleanToken) throw new HttpError(400, 'Missing confirmation token.');

  const store = await getStore();
  const matches = await store.list('teams', { field: 'confirmation_token', value: cleanToken });
  if (!matches.length) throw new HttpError(404, 'Invalid or expired confirmation link.');

  const team = matches[0];
  const docId = team.id;
  const now = new Date().toISOString();
  const newStatus = response === 'yes' ? 'active' : 'declined';
  const assigned = response === 'yes';

  await store.set('teams', docId, {
    status: newStatus,
    competition_assigned: assigned,
    confirmed_at: now,
  }, { merge: true });

  await store.set('registrations', docId, {
    status: newStatus,
    competition_assigned: assigned,
    confirmed_at: now,
  }, { merge: true });

  return {
    success: true,
    teamName: team.team_name,
    leaderName: team.leader_name,
    status: newStatus,
    competitionAssigned: assigned,
    confirmedAt: now,
  };
}

route('GET', '/teams/confirm', async (_req, url) => {
  return handleTeamConfirmation(url.searchParams.get('token'), url.searchParams.get('response'));
});

route('POST', '/teams/confirm', async (req) => {
  const b = await readBody(req);
  return handleTeamConfirmation(b.token, b.response);
});

route('GET', '/questions', async (req) => {
  requireRole(req, 'team');
  await requireOpenWindow();
  return { items: publicItems() };
});

route('GET', '/progress', async (req) => {
  const { team_key } = requireRole(req, 'team');
  const store = await getStore();
  const doc = await store.get('progress', encodeURIComponent(team_key));
  const answers = {};
  for (const [id, entry] of Object.entries(doc?.answers || {})) {
    const q = getQuestion(id);
    if (q) answers[id] = describeEntry(q, entry);
  }
  return { answers };
});

route('POST', '/answer', async (req) => {
  const { team_key, team_name } = requireRole(req, 'team');
  if (!rateLimit(`answer:${team_key}`, 30, 60000)) throw new HttpError(429, 'Slow down a little.');
  await requireOpenWindow();

  const body = await readBody(req);
  const question = getQuestion(body.id);
  const submitted = cleanString(body.answer, 200);
  if (!question) throw new HttpError(404, 'Unknown question.');
  if (!submitted) throw new HttpError(400, 'Please enter an answer.');

  const store = await getStore();
  const docId = encodeURIComponent(team_key);
  const doc = await store.get('progress', docId);
  const previous = doc?.answers?.[question.id];
  if (previous?.status === 'correct') return describeEntry(question, previous);

  const entry = {
    status: isCorrect(question, submitted) ? 'correct' : 'wrong',
    answer: submitted,
    attempts: (previous?.attempts || 0) + 1,
    answeredAt: new Date().toISOString(),
  };
  await store.set('progress', docId, {
    team_key, team_name, updated_at: new Date().toISOString(),
    answers: { [question.id]: entry },
  }, { merge: true });
  return describeEntry(question, entry);
});

// ─── Admin ──────────────────────────────────────────────────────────────────
route('POST', '/admin/login', async (req) => {
  const ip = clientIp(req);
  if (!rateLimit(`admin:${ip}`, 5, 15 * 60000)) throw new HttpError(429, 'Too many attempts. Please try again later.');
  const { code } = await readBody(req);
  const expected = config.adminCode();
  if (!expected) throw new HttpError(503, 'Admin access is not configured (set ADMIN_CODE).');
  if (typeof code !== 'string' || !safeEqual(code, expected)) throw new HttpError(401, 'Wrong admin code.');
  return { token: signToken({ role: 'admin' }, 4) };
});

route('GET', '/admin/overview', async (req) => {
  requireRole(req, 'admin');
  const store = await getStore();
  const [progressDocs, regs, start] = await Promise.all([
    store.list('progress'), store.list('registrations'), getStartTime(),
  ]);
  const progress = {};
  for (const p of progressDocs) progress[p.id] = { team_name: p.team_name, answers: p.answers || {} };
  regs.sort((a, b) => String(b.submitted_at || '').localeCompare(String(a.submitted_at || '')));
  return {
    registrations: regs,
    progress,
    questionIds: QUESTION_IDS,
    exam: {
      startTime: start ? start.toISOString() : null,
      durationMinutes: config.examMinutes(),
      status: windowStatus(start),
      serverNow: new Date().toISOString(),
    },
  };
});

route('PUT', '/admin/exam-config', async (req) => {
  requireRole(req, 'admin');
  const { startTime } = await readBody(req);
  let value = null;
  if (startTime) {
    const d = new Date(startTime);
    if (Number.isNaN(d.getTime())) throw new HttpError(400, 'Invalid date.');
    value = d.toISOString();
  }
  const store = await getStore();
  await store.set('exam_config', 'main', { startTime: value }, { merge: true });
  return { startTime: value };
});

// ─── Contact form ───────────────────────────────────────────────────────────
route('POST', '/contact', async (req) => {
  if (!rateLimit(`contact:${clientIp(req)}`, 5, 60 * 60000)) throw new HttpError(429, 'Too many messages. Please try later.');
  const b = await readBody(req);
  const msg = {
    name: cleanString(b.name, 100),
    email: normEmail(b.email),
    subject: cleanString(b.subject, 150),
    message: cleanString(b.message, 3000),
    submitted_at: new Date().toISOString(),
  };
  if (!msg.name || !isEmail(msg.email) || !msg.message) throw new HttpError(400, 'Please fill in name, a valid email and a message.');
  const store = await getStore();
  await store.add('contact_messages', msg);
  return { ok: true };
});

// ─── Ambassadors ────────────────────────────────────────────────────────────
const ownView = (a) => ({
  id: a.id, name: a.name, email: a.email, school: a.school, country: a.country,
  instagram: a.instagram, code: a.code, ref_count: a.ref_count || 0,
});

async function verifyRecaptcha(token) {
  const secret = config.recaptchaSecret();
  if (!secret) return true; // not configured (local dev)
  if (!token) return false;
  try {
    const r = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token }),
    });
    const data = await r.json();
    return !!data.success && (data.score ?? 1) >= 0.3;
  } catch {
    return false;
  }
}

function makeCode(name) {
  const prefix = name.replace(/\s+/g, '').slice(0, 4).toUpperCase();
  return `${prefix}${Math.floor(1000 + Math.random() * 9000)}`;
}

route('POST', '/ambassadors/signup', async (req) => {
  if (!rateLimit(`amb:${clientIp(req)}`, 10, 60 * 60000)) throw new HttpError(429, 'Too many attempts. Please try later.');
  const b = await readBody(req);
  if (!(await verifyRecaptcha(b.recaptchaToken))) throw new HttpError(400, 'reCAPTCHA failed. Please refresh the page and try again.');
  const data = {
    name: cleanString(b.name, 100), email: normEmail(b.email), school: cleanString(b.school, 150),
    country: cleanString(b.country, 80), instagram: cleanString(b.instagram, 60),
  };
  if (!data.name || !isEmail(data.email) || !data.school || !data.country) throw new HttpError(400, 'Please fill in all required fields.');

  const store = await getStore();
  const existing = await store.list('ambassadors', { field: 'email', value: data.email });
  if (existing.length) return { ambassador: ownView(existing[0]), existing: true };

  let code = makeCode(data.name);
  for (let i = 0; i < 5 && (await store.list('ambassadors', { field: 'code', value: code })).length; i++) code = makeCode(data.name);
  const record = { ...data, code, ref_count: 0, created_at: new Date().toISOString() };
  const id = await store.add('ambassadors', record);
  return { ambassador: ownView({ id, ...record }), existing: false };
});

route('POST', '/ambassadors/lookup', async (req) => {
  if (!rateLimit(`amblookup:${clientIp(req)}`, 10, 15 * 60000)) throw new HttpError(429, 'Too many attempts. Please try later.');
  const b = await readBody(req);
  const store = await getStore();
  const found = b.code
    ? await store.list('ambassadors', { field: 'code', value: cleanString(b.code, 20).toUpperCase() })
    : await store.list('ambassadors', { field: 'email', value: normEmail(b.email) });
  if (!found.length) throw new HttpError(404, 'No ambassador found.');
  return { ambassador: ownView(found[0]) };
});

route('GET', '/ambassadors/leaderboard', async () => {
  const store = await getStore();
  const all = await store.list('ambassadors');
  all.sort((a, b) => (b.ref_count || 0) - (a.ref_count || 0));
  // Public view: no emails or codes.
  return {
    leaderboard: all.slice(0, 20).map((a) => ({
      id: a.id, name: a.name, country: a.country, school: a.school, ref_count: a.ref_count || 0,
    })),
  };
});

route('POST', '/ambassadors/referral', async (req) => {
  if (!rateLimit(`ref:${clientIp(req)}`, 20, 60 * 60000)) throw new HttpError(429, 'Too many requests.');
  const { code } = await readBody(req);
  const store = await getStore();
  const found = await store.list('ambassadors', { field: 'code', value: cleanString(code, 20).toUpperCase() });
  if (found.length) await store.increment('ambassadors', found[0].id, 'ref_count', 1);
  return { ok: true };
});

// ─── Entry point ────────────────────────────────────────────────────────────
export async function handle(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname.replace(/^\/api/, '').replace(/\/+$/, '') || '/';
    const fn = routes[`${req.method} ${p}`];
    if (!fn) throw new HttpError(404, 'Not found.');
    await seedIfNeeded(await getStore());
    sendJson(res, 200, await fn(req, url));
  } catch (err) {
    if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message });
    if (err?.code === 'CONFIG_MISSING') {
      console.error('[server] Config error:', err.message);
      return sendJson(res, 503, { error: err.message });
    }
    console.error('[server] Unexpected error:', err);
    sendJson(res, 500, { error: 'Server error. Please try again.' });
  }
}
