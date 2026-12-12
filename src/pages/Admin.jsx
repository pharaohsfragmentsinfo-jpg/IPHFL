import { useState, useEffect, useCallback } from 'react';
import { adminLogin, fetchAdminOverview, setExamStartTime, getExamWindowStatus } from '../examAuth';

const TOKEN_KEY = 'iphfl_admin_token';

function esc(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ─── EXAM TIMER CONTROL (admin) ───────────────────────────────────────────────
function ExamTimerControl({ token, startTime, duration, onChanged }) {
  const [dateInput, setDateInput] = useState('');
  const [timeInput, setTimeInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (startTime) {
      const d = new Date(startTime);
      const pad = (n) => String(n).padStart(2, '0');
      setDateInput(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
      setTimeInput(d.toTimeString().slice(0, 5));
    }
  }, [startTime]);

  const handleSave = async () => {
    if (!dateInput || !timeInput) return;
    setSaving(true);
    const combined = new Date(`${dateInput}T${timeInput}:00`);
    await setExamStartTime(token, combined);
    onChanged();
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleClear = async () => {
    setSaving(true);
    await setExamStartTime(token, null);
    onChanged();
    setSaving(false);
  };

  const status = getExamWindowStatus(startTime, duration);
  const end = startTime ? new Date(startTime.getTime() + duration * 60 * 1000) : null;

  return (
    <div style={{ background: 'rgba(255,215,0,0.05)', border: '1px solid rgba(255,215,0,0.2)', borderRadius: '10px', padding: '1.2rem', margin: '0 auto 1.5rem', maxWidth: '1100px' }}>
      <div style={{ color: 'var(--gold)', fontWeight: 'bold', marginBottom: '0.8rem' }}>⏱ Exam Login Window ({duration} min)</div>
      <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
        <input type="date" value={dateInput} onChange={e => setDateInput(e.target.value)}
          style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(0,0,0,0.4)', color: '#fff' }} />
        <input type="time" value={timeInput} onChange={e => setTimeInput(e.target.value)}
          style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(0,0,0,0.4)', color: '#fff' }} />
        <button onClick={handleSave} disabled={saving} className="dash-btn">{saving ? 'Saving…' : saved ? '✓ Saved' : 'Set Start Time'}</button>
        {startTime && <button onClick={handleClear} disabled={saving} className="dash-btn close">Clear</button>}
      </div>
      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
        Status: <strong style={{ color: status === 'open' ? '#2ecc71' : status === 'closed' ? '#e74c3c' : 'var(--gold)' }}>{status.replace('_', ' ')}</strong>
        {startTime && <> — opens {new Date(startTime).toLocaleString()}, closes {end.toLocaleString()}</>}
        {!startTime && <> — no start time set yet, login page will show "not started" to everyone except the admin code.</>}
      </div>
    </div>
  );
}

// ─── PROGRESS TABLE (admin) ───────────────────────────────────────────────────
function ProgressTable({ progress, questionIds }) {
  const [filter, setFilter] = useState('');
  const teamKeys = Object.keys(progress).sort();
  const filtered = filter
    ? teamKeys.filter(k => k.toLowerCase().includes(filter.toLowerCase()))
    : teamKeys;

  return (
    <div style={{ margin: '0 auto', maxWidth: '1100px' }}>
      <div className="dash-search" style={{ marginBottom: '1rem' }}>
        <input
          type="text"
          placeholder="Search team..."
          value={filter}
          onChange={e => setFilter(e.target.value)}
        />
      </div>
      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', border: '1px dashed rgba(255,215,0,0.15)', borderRadius: '10px' }}>
          No teams have started answering yet.
        </div>
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Team</th>
                <th>Answered</th>
                <th>Correct</th>
                <th>Unanswered Question IDs</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(teamKey => {
                const answers = progress[teamKey]?.answers || {};
                const answeredIds = Object.keys(answers).map(Number);
                const correctCount = Object.values(answers).filter(a => a.status === 'correct').length;
                const unanswered = questionIds.filter(id => !answeredIds.includes(id));
                return (
                  <tr key={teamKey}>
                    <td className="team-name-cell">{esc(progress[teamKey]?.team_name || decodeURIComponent(teamKey))}</td>
                    <td><span className="member-badge">{answeredIds.length}/{questionIds.length}</span></td>
                    <td style={{ color: '#2ecc71' }}>{correctCount}</td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {unanswered.length === 0 ? '— all answered —' : unanswered.join(', ')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── ADMIN DASHBOARD ─────────────────────────────────────────────────────────
function AdminDashboard({ token, onLogout }) {
  const [tab, setTab] = useState('registrations'); // 'registrations' | 'progress' | 'timer'
  const [teams, setTeams] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState({});
  const [questionIds, setQuestionIds] = useState([]);
  const [startTime, setStartTime] = useState(null);
  const [duration, setDuration] = useState(75);

  const load = useCallback(async () => {
    try {
      const data = await fetchAdminOverview(token);
      setTeams(data.registrations);
      setProgress(data.progress);
      setQuestionIds(data.questionIds);
      setStartTime(data.exam.startTime ? new Date(data.exam.startTime) : null);
      setDuration(data.exam.durationMinutes);
    } catch (err) {
      console.error(err);
      if (err.status === 401) onLogout();
    } finally {
      setLoading(false);
    }
  }, [token, onLogout]);

  useEffect(() => {
    load();
    const id = setInterval(load, 8000); // live progress
    return () => clearInterval(id);
  }, [load]);

  const filtered = filter
    ? teams.filter(t =>
        [t.team_name, t.leader_name, t.leader_school, t.leader_country, t.leader_email]
          .some(v => (v || '').toLowerCase().includes(filter.toLowerCase()))
      )
    : teams;

  const totalMembers = teams.reduce((acc, t) => acc + 1 + (t.member2_name ? 1 : 0) + (t.member3_name ? 1 : 0), 0);
  const countries = new Set(teams.map(t => (t.leader_country || '').trim().toLowerCase()).filter(Boolean));

  return (
    <div className="admin-overlay">
      <div className="dash-header">
        <div className="dash-title">🏛️ Admin Dashboard</div>
        <div className="dash-actions">
          <button className={`dash-btn${tab === 'registrations' ? ' active' : ''}`} onClick={() => setTab('registrations')}>Registrations</button>
          <button className={`dash-btn${tab === 'progress' ? ' active' : ''}`} onClick={() => setTab('progress')}>Progress</button>
          <button className={`dash-btn${tab === 'timer' ? ' active' : ''}`} onClick={() => setTab('timer')}>Exam Timer</button>
          <button className="dash-btn" onClick={load}>↻ Refresh</button>
          <button className="dash-btn close" onClick={onLogout}>⎋ Sign out</button>
        </div>
      </div>

      {tab === 'timer' && <ExamTimerControl token={token} startTime={startTime} duration={duration} onChanged={load} />}

      {tab === 'progress' && <ProgressTable progress={progress} questionIds={questionIds} />}

      {tab === 'registrations' && (
        <>
          <div className="dash-stats">
            {[
              { num: teams.length, label: 'Teams' },
              { num: totalMembers, label: 'Participants' },
              { num: countries.size, label: 'Countries' },
              { num: teams.filter(t => !t.member2_name && !t.member3_name).length, label: 'Solo' },
              { num: teams.filter(t => t.member2_name && !t.member3_name).length, label: 'Duo' },
              { num: teams.filter(t => t.member2_name && t.member3_name).length, label: 'Trio' },
            ].map((s, i) => (
              <div className="stat-card" key={i}>
                <div className="stat-number">{s.num}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>
          <div className="dash-search">
            <input
              type="text"
              placeholder="Search teams, leaders, countries..."
              value={filter}
              onChange={e => setFilter(e.target.value)}
            />
          </div>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading…</div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', border: '1px dashed rgba(255,215,0,0.15)', borderRadius: '10px', margin: '0 auto', maxWidth: '1100px' }}>
              {teams.length === 0 ? 'No registrations yet.' : 'No results match your search.'}
            </div>
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Team Name</th>
                    <th>Size</th>
                    <th>Members</th>
                    <th>Leader Email</th>
                    <th>School</th>
                    <th>Country</th>
                    <th>Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t, i) => {
                    const memberCount = 1 + (t.member2_name ? 1 : 0) + (t.member3_name ? 1 : 0);
                    let dateStr = '—';
                    if (t.submitted_at) {
                      const d = new Date(t.submitted_at);
                      dateStr = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                        + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
                    }
                    return (
                      <tr key={t.id}>
                        <td style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.78rem' }}>{i + 1}</td>
                        <td className="team-name-cell">{esc(t.team_name || '—')}</td>
                        <td><span className="member-badge">{memberCount}</span></td>
                        <td>
                          <div className="members-detail">
                            <strong style={{ color: 'var(--text)' }}>{esc(t.leader_name || '—')}</strong>{' '}
                            <span style={{ color: 'rgba(255,255,255,0.3)' }}>(Leader)</span>
                            {t.member2_name && <><br />{esc(t.member2_name)}</>}
                            {t.member3_name && <><br />{esc(t.member3_name)}</>}
                          </div>
                        </td>
                        <td style={{ fontSize: '0.8rem' }}>{esc(t.leader_email || '—')}</td>
                        <td>{esc(t.leader_school || '—')}</td>
                        <td>{esc(t.leader_country || '—')}</td>
                        <td style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{dateStr}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── PAGE (admin sign-in + dashboard) ────────────────────────────────────────
export default function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || '');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const logout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken('');
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const t = await adminLogin(code);
      sessionStorage.setItem(TOKEN_KEY, t);
      setToken(t);
      setCode('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (token) return <AdminDashboard token={token} onLogout={logout} />;

  return (
    <div className="auth-page">
      <div className="glass-card auth-card">
        <h2 className="card-title" style={{ textAlign: 'center' }}>🏛️ Admin</h2>
        <form onSubmit={submit}>
          {error && <div className="inline-error" style={{ marginBottom: '1rem' }}><span>⚠️</span> {error}</div>}
          <input
            className="form-input"
            type="password"
            autoComplete="off"
            placeholder="Admin code"
            value={code}
            onChange={e => setCode(e.target.value)}
            required
          />
          <button className="submit-btn" type="submit" disabled={busy} style={{ marginTop: '1rem' }}>
            {busy ? 'Checking…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
