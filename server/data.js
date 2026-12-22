import { readFileSync } from 'node:fs';

export function cleanUsage(input) {
  if (!Array.isArray(input)) throw new Error('Usage data must be an array');
  const records = [];
  const seen = new Map();
  const quality = { input: input.length, duplicates: 0, conflicts: 0, normalized: 0, missingLatency: 0, invalidCost: 0, invalid: 0 };
  for (const row of input) {
    if (!row || typeof row.service !== 'string' || !row.service.trim() ||
        typeof row.region !== 'string' || !row.region.trim() ||
        typeof row.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) ||
        !Number.isFinite(Date.parse(row.date)) || new Date(row.date).toISOString().slice(0, 10) !== row.date ||
        !Number.isSafeInteger(row.requests) || row.requests < 0 ||
        !Number.isSafeInteger(row.errors) || row.errors < 0 || row.errors > row.requests) {
      quality.invalid++; continue;
    }
    const service = row.service.trim().toLowerCase();
    const region = row.region.trim().toLowerCase();
    if (service !== row.service || region !== row.region) quality.normalized++;
    const record = {
      date: row.date, service, region, requests: row.requests, errors: row.errors,
      p95_ms: Number.isFinite(row.p95_ms) && row.p95_ms >= 0 ? row.p95_ms : null,
      cost_usd: Number.isFinite(row.cost_usd) && row.cost_usd >= 0 ? row.cost_usd : null
    };
    const key = [record.date, service, region].join('|');
    if (seen.has(key)) {
      if (JSON.stringify(seen.get(key)) === JSON.stringify(record)) quality.duplicates++;
      else quality.conflicts++;
      continue;
    }
    if (record.p95_ms === null) quality.missingLatency++;
    if (record.cost_usd === null) quality.invalidCost++;
    seen.set(key, record);
    records.push(record);
  }
  records.sort((a, b) => a.date.localeCompare(b.date) || a.service.localeCompare(b.service));
  return { records, quality };
}

export const dataset = cleanUsage(JSON.parse(readFileSync(new URL('../data/service-usage.json', import.meta.url), 'utf8')));

function summarize(rows) {
  const requests = rows.reduce((sum, r) => sum + r.requests, 0);
  const errors = rows.reduce((sum, r) => sum + r.errors, 0);
  const latency = rows.filter(r => r.p95_ms !== null);
  return {
    requests, errors, errorRate: requests ? errors / requests * 100 : 0,
    meanP95: latency.length ? latency.reduce((sum, r) => sum + r.p95_ms, 0) / latency.length : null
  };
}

export function getOverview(records, { service = '', from = '', to = '', search = '' } = {}) {
  const allServices = [...new Set(records.map(r => r.service))].sort();
  const rows = records.filter(r => (!service || r.service === service) &&
    (!from || r.date >= from) && (!to || r.date <= to) &&
    (!search || r.service.includes(search.toLowerCase().trim())));
  const dates = [...new Set(rows.map(r => r.date))].sort();
  const series = dates.map(date => ({ date, ...summarize(rows.filter(r => r.date === date)) }));
  const services = [...new Set(rows.map(r => r.service))].map(name => {
    const items = rows.filter(r => r.service === name);
    const latestDate = items.at(-1).date;
    const latest = summarize(items.filter(r => r.date === latestDate));
    const previousDates = [...new Set(items.map(r => r.date))].filter(d => d < latestDate).slice(-7);
    const baseline = summarize(items.filter(r => previousDates.includes(r.date)));
    const delta = previousDates.length && baseline.requests ? latest.errorRate - baseline.errorRate : null;
    return {
      name, region: [...new Set(items.map(r => r.region))].join(', '),
      ...summarize(items), latestDate, latestErrorRate: latest.errorRate, delta,
      status: latest.errorRate >= 1 ? 'Investigate' : latest.errorRate >= 0.5 ? 'Watch' : 'Healthy',
      trend: [...new Set(items.map(r => r.date))].map(date => ({ date, ...summarize(items.filter(r => r.date === date)) }))
    };
  }).sort((a, b) => b.latestErrorRate - a.latestErrorRate);
  const alerts = services.filter(s => s.delta !== null && s.delta >= 0.5 && s.latestErrorRate >= 1)
    .sort((a, b) => b.delta - a.delta);
  return { allServices, bounds: { from: records[0]?.date, to: records.at(-1)?.date },
    summary: summarize(rows), series, services, alerts };
}
