# Security

## What was wrong (before)

| Problem | Effect |
|---|---|
| Firestore rules allowed `write: if true` on `exam_config` and `progress` | Anyone could change the exam start time or fake any team's progress |
| `teams` readable by anyone who knew a team name | Member emails exposed; login "check" ran in the browser |
| `registrations` readable by any (anonymous) signed-in visitor | Full participant list (names, emails, schools) could be dumped |
| Correct answers and story shipped inside the JS bundle (`storyData.json`) | Every answer visible via DevTools before the exam |
| Admin code (`20202062055`) and master code (`106060`) hard-coded in client code | Anyone reading the bundle gets admin + login bypass |
| Ambassador e-mails / reCAPTCHA token written straight to the database by the browser | Spam, data scraping, no server-side verification |

## How it works now

- **Firestore rules deny everything** (`firestore.rules`). Only the server (Firebase Admin SDK) can reach the data.
- **Server-side answer checking.** `POST /api/answer` compares against `server/data/questions.json`; the browser only receives the story, the questions, and the result. Hints and the reveal-after-3-tries come from the server too.
- **Signed sessions.** Team login returns an HMAC-signed token (8 h). Admin login uses `ADMIN_CODE` from the server environment (timing-safe comparison, 5 tries / 15 min / IP).
- **Exam window enforced on the server** for login, questions and answers.
- **Generic login errors** ("Team name or email is incorrect") so team names/emails can't be enumerated.
- **Rate limiting** on login, answers, contact form, ambassador endpoints (in-memory, per server instance; add a WAF for heavy traffic).
- **Public endpoints return minimal data** (leaderboard has no emails or codes).
- **Input validation / length limits** on every endpoint; no `dangerouslySetInnerHTML`.
- **Secrets live in env vars** (`.env` is git-ignored; see `.env.example`).

## Do this now (the old values are in git history and must be treated as leaked)

1. Deploy the new `firestore.rules` (`firebase deploy --only firestore:rules`).
2. Set a **new** `ADMIN_CODE` and `SESSION_SECRET`. Never reuse `20202062055` or `106060`.
3. Disable **Anonymous** sign-in in Firebase console → Authentication (no longer used) and restrict the old Web API key.
4. The question answers were public. If the exam hasn't happened yet, **change the questions/answers** in `server/data/questions.json`.
5. Review `registrations` / `teams` / `ambassadors` in Firestore for tampering made while rules were open.
