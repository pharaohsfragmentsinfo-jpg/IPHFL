import { createContext, useContext, useState, useEffect } from 'react';

const STORAGE_KEY = 'exam_session_v2';
const ExamAuthContext = createContext();

// session = { team_name, team_key, token }. The token is signed by the server;
// the server (not this browser) decides what it is allowed to do.
export function ExamAuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setSession(JSON.parse(raw));
    } catch {
      // ignore corrupted storage
    }
    setLoading(false);
  }, []);

  const startSession = (team, token) => {
    const newSession = { team_name: team.team_name, team_key: team.team_key, token };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(newSession));
    setSession(newSession);
  };

  const endSession = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  };

  return (
    <ExamAuthContext.Provider value={{ session, loading, startSession, endSession }}>
      {children}
    </ExamAuthContext.Provider>
  );
}

export function useExamAuth() {
  return useContext(ExamAuthContext);
}
