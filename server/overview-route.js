import { dataset, getOverview } from './data.js';

export function overviewHandler(req, res) {
  const { service = '', from = '', to = '', search = '' } = req.query;
  const validDate = d => !d || (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d);
  if (![service, from, to, search].every(v => typeof v === 'string') ||
      !validDate(from) || !validDate(to) || (from && to && from > to)) {
    return res.status(400).json({ error: 'Invalid filters or date range.' });
  }
  return res.json({ ...getOverview(dataset.records, { service, from, to, search }), quality: dataset.quality });
}
