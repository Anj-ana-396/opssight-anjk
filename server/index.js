import express from 'express';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { overviewHandler } from './overview-route.js';

const app = express();
const root = fileURLToPath(new URL('../', import.meta.url));
app.get('/api/overview', overviewHandler);

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(resolve(root, 'dist')));
  app.get('/{*path}', (_req, res) => res.sendFile(resolve(root, 'dist/index.html')));
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
}
const port = Number(process.env.PORT || 3000);
app.listen(port, '127.0.0.1', () => console.log(`OpsSight dashboard running at http://localhost:${port}`));
