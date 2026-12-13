// Runs without a database.
import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { validateStay, parseDay, nightsBetween, escapeRegex } from '../src/utils.js';

const now = parseDay('2026-01-10');

test('a stay counts nights and leaves the check-out day free', () => {
  assert.equal(validateStay('2026-01-12', '2026-01-15', now).nights.length, 3);
  const a = nightsBetween(parseDay('2026-01-12'), parseDay('2026-01-15')).map(Number);
  const b = nightsBetween(parseDay('2026-01-15'), parseDay('2026-01-16')).map(Number);
  assert.ok(!b.some((n) => a.includes(n)));
});

test('bad dates are rejected', () => {
  for (const [a, b] of [['2026-01-09', '2026-01-12'], ['2026-01-12', '2026-01-12'], ['2026-02-30', '2026-03-02'], ['x', 'y'], ['2026-01-11', '2026-03-11']]) {
    assert.throws(() => validateStay(a, b, now), { status: 400 });
  }
});

test('search text is escaped', () => assert.equal(escapeRegex('a.*(b)'), 'a\\.\\*\\(b\\)'));

test('protected routes and weak passwords are refused', async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}/api`;
  const send = (path, method = 'GET', body, headers = {}) =>
    fetch(url + path, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body) });

  assert.equal((await send('/health')).status, 200);
  for (const [path, method] of [['/bookings/mine'], ['/listings', 'POST'], ['/listings/abc', 'DELETE'], ['/reviews', 'POST'], ['/listings/mine']]) {
    assert.equal((await send(path, method)).status, 401, path);
  }
  assert.equal((await send('/bookings/mine', 'GET', undefined, { Authorization: 'Bearer nonsense' })).status, 401);
  assert.equal((await send('/auth/register', 'POST', { name: 'A', email: 'a@b.co', password: '123' })).status, 400);
  assert.equal((await send('/nothing')).status, 404);
});
