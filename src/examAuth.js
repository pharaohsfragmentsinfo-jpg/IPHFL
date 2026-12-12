import { api, ApiError } from './api';

export const EXAM_DURATION_MINUTES_DEFAULT = 75;

// Difference between the server clock and this browser's clock, so exam
// countdowns follow the server even if the visitor's clock is wrong.
let serverOffsetMs = 0;
export const serverNow = () => new Date(Date.now() + serverOffsetMs);
function syncClock(serverNowIso) {
  if (serverNowIso) serverOffsetMs = new Date(serverNowIso).getTime() - Date.now();
}

// ─── EXAM WINDOW ────────────────────────────────────────────────────────────
export async function getExamConfig() {
  const cfg = await api.get('/exam-config');
  syncClock(cfg.serverNow);
  return {
    startTime: cfg.startTime ? new Date(cfg.startTime) : null,
    durationMinutes: cfg.durationMinutes || EXAM_DURATION_MINUTES_DEFAULT,
  };
}

// Polls the server (every 10s) so pages update if the admin changes the start time.
export function subscribeExamConfig(callback) {
  let stopped = false;
  const tick = async () => {
    try {
      const cfg = await getExamConfig();
      if (!stopped) callback(cfg);
    } catch { /* keep the last known value */ }
  };
  tick();
  const id = setInterval(tick, 10000);
  return () => { stopped = true; clearInterval(id); };
}

// Returns 'not_started' | 'open' | 'closed'
export function getExamWindowStatus(startTime, durationMinutes = EXAM_DURATION_MINUTES_DEFAULT) {
  if (!startTime) return 'not_started';
  const now = serverNow();
  const end = new Date(startTime.getTime() + durationMinutes * 60000);
  if (now < startTime) return 'not_started';
  if (now > end) return 'closed';
  return 'open';
}

// ─── TEAM LOGIN & QUIZ ──────────────────────────────────────────────────────
/** Returns { success: true, team, token } or { success: false, error }. */
export async function teamLogin(teamName, email) {
  try {
    const { token, team } = await api.post('/login', { teamName, email });
    return { success: true, token, team };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export const fetchQuestions = (token) => api.get('/questions', token).then((d) => d.items);
export const fetchProgress = (token) => api.get('/progress', token).then((d) => d.answers);
export const submitAnswer = (token, id, answer) => api.post('/answer', { id, answer }, token);

// ─── ADMIN ──────────────────────────────────────────────────────────────────
export const adminLogin = (code) => api.post('/admin/login', { code }).then((d) => d.token);
export const fetchAdminOverview = (token) =>
  api.get('/admin/overview', token).then((d) => { syncClock(d.exam.serverNow); return d; });
export const setExamStartTime = (token, date) =>
  api.put('/admin/exam-config', { startTime: date ? date.toISOString() : null }, token);

export { ApiError };
