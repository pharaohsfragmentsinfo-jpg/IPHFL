import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang, t } from '../context/LanguageContext';
import { useExamAuth } from '../context/ExamAuthContext';
import { fetchQuestions, fetchProgress, submitAnswer } from '../examAuth';

function formatHint(hint, lang) {
  if (!hint) return '';
  if (hint.type === 'unit') return lang === 'ar' ? `الوحدة هي ${hint.value}` : `The unit is ${hint.value}`;
  return lang === 'ar' ? `تبدأ الإجابة بـ '${hint.value}'` : `The answer starts with '${hint.value}'`;
}

export default function StoryQuiz({ onScoreChange }) {
  const { lang } = useLang();
  const { session, endSession } = useExamAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(null); // question id being checked
  // { [id]: { answer, status: 'correct'|'wrong', attempts, hint, revealed } }
  const [answers, setAnswers] = useState({});

  // A rejected token means the session expired: go back to the login page.
  const handleApiError = (err) => {
    if (err.status === 401) {
      endSession();
      navigate('/login', { replace: true });
      return;
    }
    setLoadError(err.message);
  };

  // Load the story + questions (answers are never included) and any saved progress.
  useEffect(() => {
    if (!session?.token) return;
    (async () => {
      try {
        const [list, saved] = await Promise.all([fetchQuestions(session.token), fetchProgress(session.token)]);
        setItems(list);
        setAnswers(saved);
        const correct = Object.values(saved).filter((a) => a.status === 'correct').length;
        onScoreChange(correct * 10);
      } catch (err) {
        handleApiError(err);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  const handleAnswerSubmit = async (e, id) => {
    e.preventDefault();
    const form = e.target;
    const value = form.answer.value.trim();
    if (!value || submitting) return;

    setSubmitting(id);
    try {
      const result = await submitAnswer(session.token, id, value);
      if (result.status === 'correct' && answers[id]?.status !== 'correct') onScoreChange((s) => s + 10);
      setAnswers((prev) => ({ ...prev, [id]: result }));
      if (result.status === 'wrong') form.answer.value = '';
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="story-quiz-container" style={{ maxWidth: '900px', margin: '0 auto', padding: '1rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h2 style={{ color: 'var(--gold)', fontFamily: "'Cinzel', serif", fontSize: '2rem', marginBottom: '1rem', textShadow: '0 0 10px rgba(255,215,0,0.3)' }}>
          {t('The Hidden Laws of Amun', 'القوانين الخفية لآمون', lang)}
        </h2>
        <p style={{ color: 'var(--text-muted)' }}>
          {t('Follow the story of the four friends and solve the physics mysteries along the way.', 'اتبع قصة الأصدقاء الأربعة وحل ألغاز الفيزياء في طريقك.', lang)}
        </p>
      </div>

      {loadError && (
        <div className="inline-error" style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
          <span>⚠️</span> {loadError}
        </div>
      )}

      {items.map((item, index) => {
        if (item.type === 'story') {
          return (
            <div key={`story-${index}`} className="story-paragraph" style={{
              marginBottom: '1.5rem',
              color: 'var(--text)',
              lineHeight: 1.8,
              fontSize: '1.15rem',
              whiteSpace: 'pre-line',
              background: 'rgba(255,255,255,0.03)',
              padding: '1.5rem',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.05)',
              boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
            }}>
              {item.text}
            </div>
          );
        }

        const ansData = answers[item.id];
        const solved = ansData?.status === 'correct';
        return (
          <div key={`question-${item.id}`} className="question-card" style={{
            margin: '2rem 0',
            padding: '2rem',
            background: 'rgba(0,0,0,0.6)',
            borderRadius: '12px',
            borderLeft: '5px solid #2ecc71',
            boxShadow: '0 8px 25px rgba(0,0,0,0.4)',
            position: 'relative'
          }}>
            <div style={{ position: 'absolute', top: '-15px', left: '20px', background: '#2ecc71', color: '#000', padding: '4px 12px', borderRadius: '20px', fontWeight: 'bold', fontSize: '0.9rem', boxShadow: '0 2px 8px rgba(46, 204, 113, 0.4)' }}>
              {t('Question', 'سؤال', lang)} {item.id}
            </div>

            <p style={{ color: 'var(--gold)', lineHeight: 1.6, marginBottom: '1.5rem', fontSize: '1.2rem', marginTop: '0.5rem', fontWeight: '500' }}>
              {item.text}
            </p>

            <form onSubmit={(e) => handleAnswerSubmit(e, item.id)} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  name="answer"
                  type="text"
                  maxLength={200}
                  disabled={solved}
                  defaultValue={ansData?.answer || ''}
                  style={{
                    flex: '1 1 200px',
                    padding: '1rem',
                    borderRadius: '6px',
                    border: '1px solid rgba(46, 204, 113, 0.4)',
                    background: 'rgba(0,0,0,0.8)',
                    color: 'var(--text)',
                    fontSize: '1.05rem',
                    outline: 'none',
                    transition: 'border-color 0.3s ease'
                  }}
                  placeholder={t("Enter your answer (e.g. '30' or '30 metres')...", "أدخل إجابتك (مثال: '30' أو '30 metres')...", lang)}
                  required
                  onFocus={(e) => e.target.style.borderColor = '#2ecc71'}
                  onBlur={(e) => e.target.style.borderColor = 'rgba(46, 204, 113, 0.4)'}
                />
                <button type="submit" disabled={solved || submitting === item.id} style={{
                  padding: '1rem 2rem',
                  background: solved ? '#27ae60' : '#2ecc71',
                  color: '#000',
                  fontWeight: 'bold',
                  fontSize: '1.05rem',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: solved ? 'default' : 'pointer',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                  boxShadow: solved ? 'none' : '0 4px 12px rgba(46, 204, 113, 0.3)'
                }}>
                  {solved ? t('Solved', 'تم الحل', lang) : submitting === item.id ? '…' : t('Submit', 'إرسال', lang)}
                </button>
              </div>

              {solved && (
                <div style={{ color: '#2ecc71', fontWeight: 'bold', marginTop: '0.5rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.4rem' }}>✓</span> {t('Correct! (+10 points)', 'إجابة صحيحة! (+10 نقاط)', lang)}
                </div>
              )}

              {ansData?.status === 'wrong' && (
                <div style={{
                  color: '#e74c3c',
                  marginTop: '0.8rem',
                  background: 'rgba(231, 76, 60, 0.1)',
                  padding: '1rem',
                  borderRadius: '6px',
                  border: '1px solid rgba(231, 76, 60, 0.3)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px'
                }}>
                  <span style={{ fontSize: '1.4rem', lineHeight: '1' }}>✗</span>
                  <div>
                    <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>{t('Incorrect.', 'إجابة خاطئة.', lang)}</div>
                    {ansData.attempts === 1 && <div>{t('Try again.', 'حاول مرة أخرى.', lang)}</div>}
                    {ansData.hint && <div><span style={{ color: '#f39c12' }}>{t('Hint:', 'تلميح:', lang)} {formatHint(ansData.hint, lang)}</span></div>}
                    {ansData.revealed && <div>{t('The right answer is:', 'الإجابة الصحيحة هي:', lang)} <span style={{ color: '#fff', fontWeight: 'bold', letterSpacing: '1px' }}>{ansData.revealed}</span></div>}
                  </div>
                </div>
              )}
            </form>
          </div>
        );
      })}
    </div>
  );
}
