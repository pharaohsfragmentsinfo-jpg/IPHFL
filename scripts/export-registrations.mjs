/**
 * Export registrations to an Excel file.   npm run export-registrations
 */
import { createRequire } from 'node:module';
import { getStore } from '../server/store.js';

try { process.loadEnvFile('.env'); } catch { /* no .env: use defaults */ }
const XLSX = createRequire(import.meta.url)('xlsx');

const store = await getStore();
const rows = await store.list('registrations');
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Registrations');
XLSX.writeFile(wb, 'registrations.xlsx');
console.log(`Exported ${rows.length} registrations to registrations.xlsx`);
process.exit(0);
