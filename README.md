# Pharaohs' Fragments (IPhFL) website

React + Vite front end, with a small backend (`server/`, exposed as `/api/*`) that owns all data and secrets.

## Run it locally

Requires [Node.js](https://nodejs.org) 20.12 or newer.

```bash
npm install
npm run setup     # creates .env with fresh secrets and prints your admin code
npm run dev       # http://localhost:5173
```

That's it - no Firebase account needed locally. Data is stored in `server/.data/db.json` (git-ignored).

| What | Where |
|---|---|
| Website | http://localhost:5173 |
| Team login (demo) | team name `Demo Team`, email `demo@example.com` |
| Admin dashboard | http://localhost:5173/admin (code is in `.env` → `ADMIN_CODE`) |

The exam only accepts logins inside its time window. Open `/admin` → **Exam Timer**, set a start time a few minutes in the past, then log in as the demo team.

## Project layout

```
api/[...path].js      Vercel serverless entry (forwards to server/router.js)
server/router.js      All API endpoints (login, answers, admin, contact, ambassadors)
server/store.js       Database layer: local JSON file  <->  Firestore (Admin SDK)
server/lib.js         Signed session tokens, rate limiting, helpers
server/questions.js   Question bank logic (answers never leave the server)
server/data/          questions.json  (private: contains the answers)
src/                  React app (pages, components, api.js, examAuth.js)
scripts/              setup, import-teams, export-registrations
firestore.rules       Deny-all: browsers cannot touch the database
```

## Production (Vercel + Firestore)

1. Firebase console → Project settings → Service accounts → **Generate new private key**.
2. In Vercel → Project → Environment Variables add:
   - `FIREBASE_SERVICE_ACCOUNT` = the JSON file's contents (or its base64)
   - `SESSION_SECRET` = a long random string
   - `ADMIN_CODE` = your admin code (choose a new, strong one)
   - `RECAPTCHA_SECRET` (optional) = reCAPTCHA v3 secret key
3. Deploy the deny-all rules: `firebase deploy --only firestore:rules`.
4. Import the teams: put the key in `.env` (`FIREBASE_SERVICE_ACCOUNT_FILE=serviceAccountKey.json`) and run
   `npm run import-teams -- registrations.xlsx`.

## Security model

See [SECURITY.md](SECURITY.md). In short: the browser never reads Firestore, answers are checked on the server, and admin features need a server-verified code.
