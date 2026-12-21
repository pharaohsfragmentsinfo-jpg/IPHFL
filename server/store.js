// Data-access layer. Two interchangeable backends:
//   - "firestore": Firebase Admin SDK (production). Used when service-account
//     credentials are configured. Firestore security rules deny ALL client
//     access, so this server is the only way to reach the data.
//   - "file": a JSON file under server/.data/ (local development, zero setup).
//
// Interface (all async):
//   get(col, id)                      -> object | null
//   set(col, id, data, {merge})       -> void
//   add(col, data)                    -> id
//   list(col, {field, value})         -> [{id, ...data}]
//   increment(col, id, field, by)     -> void
//   remove(col, id)                   -> void
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Firestore Timestamps -> ISO strings, recursively, so the API only ever
// returns plain JSON.
function plain(value) {
  if (value === null || typeof value !== 'object') return value;
  if (typeof value.toDate === 'function') return value.toDate().toISOString();
  if (Array.isArray(value)) return value.map(plain);
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plain(v)]));
}

function deepMerge(target, source) {
  const out = { ...target };
  for (const [k, v] of Object.entries(source)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object') {
      out[k] = deepMerge(out[k], v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

// ─── File backend ───────────────────────────────────────────────────────────
function createFileStore() {
  const dir = path.join(ROOT, 'server', '.data');
  const file = path.join(dir, 'db.json');
  let cache = null;

  const load = () => {
    if (cache) return cache;
    try {
      cache = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      cache = {};
    }
    return cache;
  };
  const save = () => {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(cache, null, 2));
  };
  const col = (name) => (load()[name] ??= {});

  return {
    kind: 'file',
    async get(c, id) {
      return col(c)[id] ?? null;
    },
    async set(c, id, data, { merge = false } = {}) {
      const bucket = col(c);
      bucket[id] = merge && bucket[id] ? deepMerge(bucket[id], data) : data;
      save();
    },
    async add(c, data) {
      const id = crypto.randomBytes(10).toString('hex');
      col(c)[id] = data;
      save();
      return id;
    },
    async list(c, filter) {
      return Object.entries(col(c))
        .filter(([, d]) => !filter || d[filter.field] === filter.value)
        .map(([id, d]) => ({ id, ...d }));
    },
    async increment(c, id, field, by = 1) {
      const doc = col(c)[id];
      if (doc) {
        doc[field] = (doc[field] || 0) + by;
        save();
      }
    },
    async remove(c, id) {
      delete col(c)[id];
      save();
    },
  };
}

// ─── Firestore backend ──────────────────────────────────────────────────────
function loadServiceAccount() {
  const inline = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (inline) {
    const text = inline.trim().startsWith('{') ? inline : Buffer.from(inline, 'base64').toString('utf8');
    const parsed = JSON.parse(text);
    if (typeof parsed.private_key === 'string') {
      parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
    }
    return parsed;
  }
  const file = process.env.FIREBASE_SERVICE_ACCOUNT_FILE;
  if (file) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(ROOT, file), 'utf8'));
    if (typeof parsed.private_key === 'string') {
      parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
    }
    return parsed;
  }
  return null;
}

async function createFirestoreStore(serviceAccount) {
  const { initializeApp, cert, getApps } = await import('firebase-admin/app');
  const { getFirestore, FieldValue } = await import('firebase-admin/firestore');
  if (!getApps().length) initializeApp({ credential: cert(serviceAccount) });
  const db = getFirestore();

  return {
    kind: 'firestore',
    async get(c, id) {
      const snap = await db.collection(c).doc(id).get();
      return snap.exists ? plain(snap.data()) : null;
    },
    async set(c, id, data, { merge = false } = {}) {
      await db.collection(c).doc(id).set(data, { merge });
    },
    async add(c, data) {
      const ref = await db.collection(c).add(data);
      return ref.id;
    },
    async list(c, filter) {
      const ref = filter ? db.collection(c).where(filter.field, '==', filter.value) : db.collection(c);
      const snap = await ref.get();
      return snap.docs.map((d) => ({ id: d.id, ...plain(d.data()) }));
    },
    async increment(c, id, field, by = 1) {
      await db.collection(c).doc(id).update({ [field]: FieldValue.increment(by) });
    },
    async remove(c, id) {
      await db.collection(c).doc(id).delete();
    },
  };
}

let storePromise = null;
export function getStore() {
  storePromise ??= (async () => {
    try {
      const account = loadServiceAccount();
      if (account) return await createFirestoreStore(account);
      if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
        const err = new Error('Database is not configured on the server (missing FIREBASE_SERVICE_ACCOUNT).');
        err.code = 'CONFIG_MISSING';
        throw err;
      }
      return createFileStore();
    } catch (err) {
      storePromise = null;
      throw err;
    }
  })();
  return storePromise;
}
