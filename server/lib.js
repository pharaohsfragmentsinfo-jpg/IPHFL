// Small shared helpers: signed tokens, rate limiting, request/response utils.
import crypto from 'node:crypto';

// ─── Config ─────────────────────────────────────────────────────────────────
const isProd = () => !!process.env.VERCEL || process.env.NODE_ENV === 'production';

let devSecret = null;
function sessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (isProd()) throw new Error('SESSION_SECRET is not configured.');
  // Dev only: random per-process secret (sessions reset when the server restarts).
  devSecret ??= crypto.randomBytes(32).toString('hex');
  return devSecret;
}

export const config = {
  examMinutes: () => Number(process.env.EXAM_DURATION_MINUTES) || 75,
  adminCode: () => process.env.ADMIN_CODE || '',
  recaptchaSecret: () => process.env.RECAPTCHA_SECRET || '',
  sessionHours: 8,
};

// ─── Tokens (HMAC-SHA256, "payload.signature") ──────────────────────────────
const b64 = (buf) => Buffer.from(buf).toString('base64url');

export function signToken(payload, ttlHours = config.sessionHours) {
  const body = b64(JSON.stringify({ ...payload, exp: Date.now() + ttlHours * 3600 * 1000 }));
  const sig = crypto.createHmac('sha256', sessionSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', sessionSecret()).update(body).digest('base64url');
  if (!safeEqual(sig, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return payload.exp > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

export function safeEqual(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

// ─── Rate limiting (in-memory; best effort per server instance) ─────────────
const buckets = new Map();
export function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return true;
}

// ─── HTTP helpers ───────────────────────────────────────────────────────────
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  return (typeof fwd === 'string' ? fwd.split(',')[0].trim() : '') || req.socket?.remoteAddress || 'unknown';
}

export async function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      try { return JSON.parse(req.body); } catch { throw new HttpError(400, 'Invalid JSON.'); }
    }
    return req.body;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 100 * 1024) throw new HttpError(413, 'Request too large.');
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'Invalid JSON.');
  }
}

export function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(data));
}

export function bearer(req) {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7) : '';
}

// ─── Input helpers ──────────────────────────────────────────────────────────
export function cleanString(value, max = 200) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : '';
}
export const normTeamKey = (name) => cleanString(name, 200).toLowerCase().replace(/\s+/g, ' ');
export const normEmail = (email) => cleanString(email, 254).toLowerCase();
export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
