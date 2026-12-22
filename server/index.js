import express from 'express';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { dataset, getOverview } from './data.js';

const app = express();
const root = fileURLToPath(new URL('../', import.meta.url));
app.get('/api/overview', (req, res) => {
  const { service = '', from = '', to = '', search = '' } = req.query;
  const validDate = d => !d || (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d);
  if (![service, from, to, search].every(v => typeof v === 'string') ||
      !validDate(from) || !validDate(to) || (from && to && from > to)) {
    return res.status(400).json({ error: 'Invalid filters or date range.' });
  }
  res.json({ ...getOverview(dataset.records, { service, from, to, search }), quality: dataset.quality });
});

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
