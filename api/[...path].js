import { handle } from '../server/router.js';

// Vercel serverless entry: every /api/* request is routed through server/router.js
export default function handler(req, res) {
  return handle(req, res);
}
