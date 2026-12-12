import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Runs the backend (server/router.js) inside the Vite dev server, so a single
// `npm run dev` starts both the website and the /api endpoints.
function apiDevServer(env) {
  return {
    name: 'local-api',
    configureServer(server) {
      Object.assign(process.env, { ...env, ...process.env });
      server.middlewares.use('/api', async (req, res) => {
        req.url = '/api' + req.url; // connect strips the mount path
        const { handle } = await server.ssrLoadModule('/server/router.js');
        handle(req, res);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ''); // all vars from .env (not only VITE_*)
  return {
    plugins: [react(), apiDevServer(env)],
  };
});
