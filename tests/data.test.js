import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanUsage, dataset, getOverview } from '../server/data.js';

const row = { date: '2026-10-01', service: 'Auth', region: 'US', requests: 100, errors: 2, p95_ms: 50, cost_usd: 3 };

test('normalizes keys, skips duplicate and conflicting rows, preserves missing metrics', () => {
  const { records, quality } = cleanUsage([row, { ...row, service:'auth', region:'us' },
    { ...row, service:'AUTH', requests: 200 }, { ...row, date:'2026-10-02', p95_ms:null, cost_usd:-3 }]);
  assert.equal(records.length, 2);
  assert.equal(records[0].service, 'auth');
  assert.equal(quality.duplicates, 1);
  assert.equal(quality.conflicts, 1);
  assert.equal(quality.missingLatency, 1);
  assert.equal(quality.invalidCost, 1);
  assert.equal(records[1].cost_usd, null);
});

test('rejects invalid dates and impossible counts', () => {
  const { records, quality } = cleanUsage([{...row, date:'2026-02-30'}, {...row, errors:101}, {...row, requests:-1}]);
  assert.equal(records.length, 0);
  assert.equal(quality.invalid, 3);
});

test('filters and computes rates from totals, excluding missing latency', () => {
  const { records } = cleanUsage([row, {...row, date:'2026-10-02', requests:300, errors:3, p95_ms:null}]);
  const overview = getOverview(records, { service:'auth', from:'2026-10-01', to:'2026-10-02' });
  assert.equal(overview.summary.requests, 400);
  assert.equal(overview.summary.errorRate, 1.25);
  assert.equal(overview.summary.meanP95, 50);
  assert.equal(getOverview(records, { search:'missing' }).services.length, 0);
});

test('supplied dataset has eight normalized services and identifies the latest spike', () => {
  const overview = getOverview(dataset.records);
  assert.equal(overview.allServices.length, 8);
  assert.equal(overview.series.length, 30);
  assert.equal(overview.alerts[0].name, 'search');
});
