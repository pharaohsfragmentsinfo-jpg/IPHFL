import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang, t } from '../context/LanguageContext';
import { useExamAuth } from '../context/ExamAuthContext';
import StoryQuiz from '../components/StoryQuiz';
import { subscribeExamConfig, serverNow } from '../examAuth';

function formatCountdown(ms) {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':');
}

// ─── EXAM COUNTDOWN BANNER (participants) ─────────────────────────────────────
function ExamCountdownBanner({ onTimeUp }) {
  const [startTime, setStartTime] = useState(null);
  const [now, setNow] = useState(serverNow());
  const [duration, setDuration] = useState(75);
  const [firedTimeUp, setFiredTimeUp] = useState(false);

  useEffect(() => {
    const unsub = subscribeExamConfig(({ startTime, durationMinutes }) => { setStartTime(startTime); setDuration(durationMinutes); });
    return unsub;
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(id);
  }, []);

  const end = startTime ? new Date(startTime.getTime() + duration * 60 * 1000) : null;
  const remaining = end ? end - now : null;

  useEffect(() => {
    if (remaining !== null && remaining <= 0 && !firedTimeUp) {
      setFiredTimeUp(true);
      onTimeUp?.();
    }
  }, [remaining, firedTimeUp, onTimeUp]);

  if (!end) return null;

  const low = remaining < 5 * 60 * 1000;

  return (
    <div style={{
      position: 'fixed', top: 'calc(var(--nav-h) + 20px)', right: '20px', zIndex: 990,
      background: low ? 'rgba(231,76,60,0.15)' : 'rgba(8, 12, 30, 0.8)',
      border: `1px solid ${low ? '#e74c3c' : 'var(--glass-border)'}`,
      padding: '1rem 2rem', borderRadius: 'var(--radius)', backdropFilter: 'blur(12px)',
      boxShadow: '0 8px 32px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', alignItems: 'center'
    }}>
      <div style={{ color: low ? '#e74c3c' : 'var(--gold)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '8px', fontWeight: '600' }}>
        Time Remaining
      </div>
      <div style={{ color: '#fff', fontSize: '2.2rem', fontWeight: 'bold', fontFamily: "'Cinzel', serif", lineHeight: '1' }}>
        {formatCountdown(remaining)}
      </div>
    </div>
  );
}

// ─── COMPETITION PAGE ─────────────────────────────────────────────────────────
export default function Competition() {
  const { lang } = useLang();
  const { session, endSession } = useExamAuth();
  const navigate = useNavigate();

  // Score State
  const [score, setScore] = useState(0);

  // When the exam window ends, send the team back to the login page.
  const handleTimeUp = () => {
    endSession();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <ExamCountdownBanner onTimeUp={handleTimeUp} />

      <div className="scoreboard-widget" style={{ position: 'fixed', top: 'calc(var(--nav-h) + 20px)', left: '20px', zIndex: 990, background: 'rgba(8, 12, 30, 0.8)', border: '1px solid var(--glass-border)', padding: '1rem 2rem', borderRadius: 'var(--radius)', backdropFilter: 'blur(12px)', boxShadow: '0 8px 32px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', alignItems: 'center', transition: 'all 0.3s ease' }}>
          <div style={{ color: 'var(--gold)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '8px', fontWeight: '600' }}>{t('Score', 'النتيجة', lang)}</div>
          <div style={{ color: '#fff', fontSize: '2.2rem', fontWeight: 'bold', fontFamily: "'Cinzel', serif", lineHeight: '1', textShadow: '0 0 15px rgba(255,215,0,0.5)' }}>{score}</div>
      </div>

      <div className="competition-hero" style={{ textAlign: 'center', marginBottom: '3rem', paddingTop: '2rem' }}>
          <div className="pyramid-nav-logo" style={{ margin: '0 auto 1.5rem', transform: 'scale(2.5)' }}>
              <div className="pyramid-main" />
              <div className="pyramid-small-left" />
              <div className="pyramid-small-right" />
          </div>
          <h1 className="hero-title">{t("The Arena Awaits", "الساحة في انتظارك", lang)}</h1>
          <p className="hero-subtitle" style={{ letterSpacing: '4px' }}>
              {t('Prove Your Worth', 'أثبت جدارتك', lang)}
          </p>
          {session?.team_name && (
            <p style={{ color: 'var(--gold)', marginTop: '0.5rem', fontWeight: 'bold' }}>
              {t('Team', 'الفريق', lang)}: {session.team_name}
            </p>
          )}
      </div>

      <div className="glass-card">
          <h2 className="card-title">{t('Competition Overview', 'نظرة عامة على المسابقة', lang)}</h2>
          <div className="card-content">
              <p>
                  {t("The Pharaohs' Fragments League is an elite competition testing the brightest minds in physics. Only those who possess profound knowledge and strategic thinking will emerge victorious.", 'دوري شظايا الفراعنة هو مسابقة لنخبة العقول اللامعة في الفيزياء. فقط من يمتلكون المعرفة العميقة والتفكير الاستراتيجي سيخرجون منتصرين.', lang)}
              </p>
              <p>
                  {t('Participants will face challenges inspired by ancient Egyptian mysteries, applying modern scientific principles to decipher the enigmatic fragments of the past.', 'سيواجه المشاركون تحديات مستوحاة من أسرار مصر القديمة، وتطبيق المبادئ العلمية الحديثة لفك رموز الشظايا الغامضة من الماضي.', lang)}
              </p>
          </div>
      </div>

      <div className="glass-card" style={{ padding: '0', background: 'transparent', border: 'none', boxShadow: 'none' }}>
          <StoryQuiz onScoreChange={setScore} />
      </div>
    </>
  );
}
