// Question bank. The answers live ONLY on the server (server/data/questions.json)
// and are never sent to the browser, except the "reveal" after 3 wrong tries.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'questions.json');
const items = JSON.parse(fs.readFileSync(file, 'utf8'));

const byId = new Map(items.filter((i) => i.type === 'question').map((q) => [String(q.id), q]));

export const QUESTION_IDS = [...byId.keys()].map(Number);
export const getQuestion = (id) => byId.get(String(id));

/** Story + questions with the answers stripped out. */
export function publicItems() {
  return items.map((i) =>
    i.type === 'question' ? { type: 'question', id: i.id, text: i.text } : { type: 'story', text: i.text }
  );
}

const normalize = (s) => String(s).replace(/[−–]/g, '-').trim().toLowerCase();

/** Exact match, or just the leading number ("30" for "30 metres"). */
export function isCorrect(question, submitted) {
  const user = normalize(submitted);
  const right = normalize(question.answer);
  const num = right.match(/^([+-]?\d*\.?\d+)/);
  return user === right || (num !== null && user === num[1]);
}

function hintFor(answer) {
  const parts = String(answer).split(' ');
  return parts.length > 1
    ? { type: 'unit', value: parts.slice(1).join(' ') }
    : { type: 'starts', value: String(answer).charAt(0) };
}

/** What the browser may know about one saved answer. */
export function describeEntry(question, entry) {
  const wrong = entry.status === 'wrong';
  return {
    status: entry.status,
    answer: entry.answer || '',
    attempts: entry.attempts || 1,
    hint: wrong && entry.attempts === 2 ? hintFor(question.answer) : null,
    revealed: wrong && entry.attempts >= 3 ? question.answer : null,
  };
}
