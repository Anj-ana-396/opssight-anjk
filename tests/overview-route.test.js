import test from 'node:test';
import assert from 'node:assert/strict';
import { overviewHandler } from '../server/overview-route.js';
import app from '../api/overview.js';

function request(query) {
  const response = { code: 200, status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; } };
  return overviewHandler({ query }, response);
}

test('Vercel entry exports an Express handler and returns the dataset', () => {
  assert.equal(typeof app, 'function');
  const response = request({ service: 'search' });
  assert.equal(response.code, 200);
  assert.equal(response.body.services.length, 1);
  assert.equal(response.body.services[0].name, 'search');
  assert.equal(response.body.series.length, 30);
});

test('invalid filters return a client error', () => {
  assert.equal(request({ from: '2026-02-30' }).code, 400);
  assert.equal(request({ from: '2026-10-20', to: '2026-10-01' }).code, 400);
  assert.equal(request({ service: ['search'] }).code, 400);
});
