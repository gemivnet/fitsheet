// The API has no auth, so CORS is what stops an unrelated website reading it or wiping it
// from a browser that can reach the server.

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Server } from 'node:http';
import { openDb, type DB } from './db/index';
import { migrate } from './db/migrate';
import { seedDefaults } from './seed';
import { buildServer } from './server';
import { isAllowedOrigin } from './corsPolicy';

test('isAllowedOrigin: loopback dev origins only, unless CORS_ORIGIN pins one', () => {
  assert.equal(isAllowedOrigin(undefined, undefined), false);
  assert.equal(isAllowedOrigin('http://localhost:8081', undefined), true);
  assert.equal(isAllowedOrigin('http://127.0.0.1:19006', undefined), true);
  assert.equal(isAllowedOrigin('http://[::1]:8081', undefined), true);
  assert.equal(isAllowedOrigin('https://evil.example', undefined), false);
  assert.equal(isAllowedOrigin('http://localhost.evil.example', undefined), false);
  assert.equal(isAllowedOrigin('https://app.example', 'https://app.example'), true);
  assert.equal(isAllowedOrigin('http://localhost:8081', 'https://app.example'), false);
});

let db: DB;
let srv: Server;
let base = '';
const saved = process.env.CORS_ORIGIN;

before(async () => {
  delete process.env.CORS_ORIGIN;
  db = openDb(':memory:');
  migrate(db);
  seedDefaults(db);
  const app = buildServer(db);
  await new Promise<void>((resolve) => {
    srv = app.listen(0, () => resolve());
  });
  base = `http://127.0.0.1:${(srv.address() as { port: number }).port}`;
});

after(() => {
  srv.close();
  db.close();
  if (saved !== undefined) process.env.CORS_ORIGIN = saved;
});

test('a foreign website gets no CORS grant to read data or preflight the reset', async () => {
  const get = await fetch(`${base}/api/weight`, { headers: { Origin: 'https://evil.example' } });
  assert.equal(get.status, 200); // the server answers; the browser withholds it without the header
  assert.equal(get.headers.get('access-control-allow-origin'), null);

  const pre = await fetch(`${base}/api/dev/reset`, {
    method: 'OPTIONS',
    headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' },
  });
  assert.equal(pre.headers.get('access-control-allow-origin'), null);
});

test('a loopback dev server still gets CORS', async () => {
  const r = await fetch(`${base}/api/health`, { headers: { Origin: 'http://localhost:8081' } });
  assert.equal(r.headers.get('access-control-allow-origin'), 'http://localhost:8081');
});
