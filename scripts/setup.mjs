// Creates a .env with freshly generated secrets for local development.
//   npm run setup
import fs from 'node:fs';
import crypto from 'node:crypto';

if (fs.existsSync('.env')) {
  console.log('.env already exists - leaving it untouched.');
  process.exit(0);
}
const example = fs.readFileSync('.env.example', 'utf8');
const adminCode = crypto.randomBytes(5).toString('hex');
const env = example
  .replace('SESSION_SECRET=', `SESSION_SECRET=${crypto.randomBytes(32).toString('hex')}`)
  .replace('ADMIN_CODE=', `ADMIN_CODE=${adminCode}`);
fs.writeFileSync('.env', env);
console.log('Created .env');
console.log(`Admin code for http://localhost:5173/admin  ->  ${adminCode}`);
