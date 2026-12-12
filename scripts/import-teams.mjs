/**
 * Import teams from the registrations spreadsheet into the `teams` collection
 * (this is what the exam login checks against).
 *
 *   npm run import-teams -- path/to/registrations.xlsx
 *
 * Uses the same storage as the server: Firestore when FIREBASE_SERVICE_ACCOUNT*
 * is set in .env, otherwise the local JSON file (server/.data/db.json).
 * Re-running is safe: teams are keyed by normalized team name and overwritten.
 */
import { createRequire } from 'node:module';
import { getStore } from '../server/store.js';
import { normTeamKey, normEmail, cleanString } from '../server/lib.js';

try { process.loadEnvFile('.env'); } catch { /* no .env: use defaults */ }
const XLSX = createRequire(import.meta.url)('xlsx');

const file = process.argv[2];
if (!file) {
  console.error('Usage: npm run import-teams -- path/to/registrations.xlsx');
  process.exit(1);
}

const store = await getStore();
const wb = XLSX.readFile(file);
const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });

let written = 0;
let skipped = 0;
for (const r of rows) {
  const teamName = cleanString(r.team_name);
  if (!teamName) { skipped++; continue; }
  const key = normTeamKey(teamName);
  await store.set('teams', encodeURIComponent(key), {
    team_name: teamName,
    team_key: key,
    emails: [r.leader_email, r.member2_email, r.member3_email].map(normEmail).filter(Boolean),
    leader_name: cleanString(r.leader_name),
    leader_school: cleanString(r.leader_school),
    leader_country: cleanString(r.leader_country),
    member2_name: cleanString(r.member2_name),
    member3_name: cleanString(r.member3_name),
    status: cleanString(r.STATUS || r.status),
    imported_at: new Date().toISOString(),
  });
  written++;
  if (written % 100 === 0) console.log(`Imported ${written}...`);
}
console.log(`Done (${store.kind}). Imported ${written} teams, skipped ${skipped} blank rows.`);
process.exit(0);
