// Full flow against a running server with a database: node tests/e2e.js
// It creates test records, so use a local or throwaway database.
import assert from 'node:assert/strict';

const BASE = process.env.API_URL || 'http://localhost:5000/api';
const run = Date.now();
let step = 0;

async function call(method, path, { token, body, form } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && { 'Content-Type': 'application/json' }) },
    body: form || (body && JSON.stringify(body)),
  });
  return { status: res.status, data: res.status === 204 ? null : await res.json() };
}
const check = (label, res, status) => {
  assert.equal(res.status, status, `${label}: ${JSON.stringify(res.data)}`);
  console.log(`ok ${++step} - ${label}`);
  return res.data;
};
const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const register = async (role, tag) =>
  check(`register ${tag}`, await call('POST', '/auth/register', { body: { name: tag, email: `${tag}${run}@test.dev`, password: 'password123', role } }), 201).token;

const host = await register('host', 'host');
const other = await register('host', 'otherhost');
const guest = await register('guest', 'guest');
const guest2 = await register('guest', 'guest2');

const form = new FormData();
Object.entries({ title: `Test stay ${run}`, description: 'x', type: 'House', city: 'Testville', country: 'India', pricePerNight: 1000, maxGuests: 2, lat: 17.4, lng: 78.5 })
  .forEach(([k, v]) => form.append(k, v));
form.append('image', new Blob([Buffer.from('89504e470d0a1a0a', 'hex')], { type: 'image/png' }), 'a.png');
const listing = check('host creates listing with image', await call('POST', '/listings', { token: host, form }), 201);
check('guest cannot create listing', await call('POST', '/listings', { token: guest, body: {} }), 403);
check('other host cannot edit', await call('PUT', `/listings/${listing._id}`, { token: other, body: { title: 'x' } }), 403);
check('owner can edit', await call('PUT', `/listings/${listing._id}`, { token: host, body: { pricePerNight: 1500 } }), 200);

const book = (token, a, b) => call('POST', '/bookings', { token, body: { listingId: listing._id, checkIn: day(a), checkOut: day(b), guests: 2 } });
const race = await Promise.all([book(guest, 10, 13), book(guest2, 11, 14)]);
assert.deepEqual(race.map((r) => r.status).sort(), [201, 409]);
console.log(`ok ${++step} - two overlapping requests at once: only one succeeds`);
const winner = race[0].status === 201 ? { token: guest, data: race[0].data } : { token: guest2, data: race[1].data };
assert.equal(winner.data.totalPrice, 4500);
const busy = check('search hides booked dates', await call('GET', `/listings?q=${run}&checkIn=${day(11)}&checkOut=${day(12)}`), 200);
assert.equal(busy.length, 0);
check('cannot delete with upcoming booking', await call('DELETE', `/listings/${listing._id}`, { token: host }), 409);
check('cannot review before the stay', await call('POST', '/reviews', { token: winner.token, body: { listingId: listing._id, rating: 5, comment: 'x' } }), 403);
check('cancel booking', await call('PATCH', `/bookings/${winner.data._id}/cancel`, { token: winner.token }), 200);
const again = check('cancelled dates can be booked again', await book(guest, 10, 13), 201);
check('cancel again', await call('PATCH', `/bookings/${again._id}/cancel`, { token: guest }), 200);
check('owner deletes listing', await call('DELETE', `/listings/${listing._id}`, { token: host }), 204);
console.log('\nAll end-to-end checks passed');
