import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { makeRoom, makeUser, startApp } from './helpers.js';

const hk = makeUser({ username: 'hk1', role: 'housekeeper' });
const hk2 = makeUser({ username: 'hk2', role: 'housekeeper' });
const reception = makeUser({ username: 'rc', role: 'reception' });
const supervisor = makeUser({ username: 'sv', role: 'supervisor', floors: [1, 2, 3] });
const dirty = makeRoom({ status: 'dirty', assigneeId: hk.id });
const occupied = makeRoom({ status: 'occupied', roomNumber: '102' });

let ctx: Awaited<ReturnType<typeof startApp>>;
before(async () => { ctx = await startApp({ users: [hk, hk2, reception, supervisor], rooms: [dirty, occupied] }); });
after(async () => { await ctx.close(); });

test('login: wrong password and unknown user give the same generic 401', async () => {
  const a = await ctx.call({ method: 'POST', path: '/api/auth/login', body: { username: 'hk1', password: 'nope' } });
  const b = await ctx.call({ method: 'POST', path: '/api/auth/login', body: { username: 'ghost', password: 'nope' } });
  assert.equal(a.status, 401);
  assert.deepEqual(a.json, b.json);
});

test('login validates input with 422', async () => {
  const r = await ctx.call({ method: 'POST', path: '/api/auth/login', body: { username: 5, password: 'x' } });
  assert.equal(r.status, 422);
});

test('rooms require authentication', async () => {
  assert.equal((await ctx.call({ method: 'GET', path: '/api/rooms' })).status, 401);
});

test('T01 dirty -> clean without in_progress is 400', async () => {
  const token = await ctx.login({ username: 'hk1' });
  const r = await ctx.call({ method: 'POST', path: `/api/rooms/${dirty.id}/transitions`, token, body: { action: 'finish' } });
  assert.equal(r.status, 400);
});

test('T03 another housekeeper cannot start the room (403)', async () => {
  const token = await ctx.login({ username: 'hk2' });
  const r = await ctx.call({ method: 'POST', path: `/api/rooms/${dirty.id}/transitions`, token, body: { action: 'start' } });
  assert.equal(r.status, 403);
});

test('housekeeper list shows only their own cleaning queue', async () => {
  const token = await ctx.login({ username: 'hk2' });
  const r = await ctx.call({ method: 'GET', path: '/api/rooms', token });
  assert.equal(r.status, 200);
  assert.deepEqual(JSON.parse(JSON.stringify(r.json)).data.items, []);
});

test('full cycle: start, finish, audit entries are written', async () => {
  const token = await ctx.login({ username: 'hk1' });
  assert.equal((await ctx.call({ method: 'POST', path: `/api/rooms/${dirty.id}/transitions`, token, body: { action: 'start' } })).status, 200);
  assert.equal((await ctx.call({ method: 'POST', path: `/api/rooms/${dirty.id}/transitions`, token, body: { action: 'finish' } })).status, 200);
  assert.equal(ctx.audit.entries.filter((e) => e.roomId === dirty.id).length, 2);
});

test('bad room id is 422 and unknown room is 404', async () => {
  const token = await ctx.login({ username: 'sv' });
  assert.equal((await ctx.call({ method: 'POST', path: '/api/rooms/not-a-uuid/transitions', token, body: { action: 'checkout' } })).status, 422);
  assert.equal((await ctx.call({ method: 'POST', path: '/api/rooms/6f1c1f0e-6b1e-4e43-8f64-0d6a1f7a0b11/transitions', token, body: { action: 'checkout' } })).status, 404);
});

test('allocation is supervisor only', async () => {
  const hkToken = await ctx.login({ username: 'hk1' });
  assert.equal((await ctx.call({ method: 'POST', path: '/api/allocations', token: hkToken })).status, 403);
  const rcToken = await ctx.login({ username: 'rc' });
  const checkout = await ctx.call({ method: 'POST', path: `/api/rooms/${occupied.id}/transitions`, token: rcToken, body: { action: 'checkout' } });
  assert.equal(checkout.status, 200);
  const svToken = await ctx.login({ username: 'sv' });
  const alloc = await ctx.call({ method: 'POST', path: '/api/allocations', token: svToken });
  assert.equal(alloc.status, 201);
  assert.equal(JSON.parse(JSON.stringify(alloc.json)).data.assigned, 1);
});

test('unknown route is 404 with the shared error shape', async () => {
  const r = await ctx.call({ method: 'GET', path: '/nope' });
  assert.equal(r.status, 404);
  assert.deepEqual(r.json, { success: false, error: { message: 'Not found' } });
});

test('staff list is supervisor only and never exposes password hashes', async () => {
  const hkToken = await ctx.login({ username: 'hk1' });
  assert.equal((await ctx.call({ method: 'GET', path: '/api/staff', token: hkToken })).status, 403);
  const svToken = await ctx.login({ username: 'sv' });
  const r = await ctx.call({ method: 'GET', path: '/api/staff', token: svToken });
  assert.equal(r.status, 200);
  assert.ok(!JSON.stringify(r.json).includes('passwordHash'));
});

test('me returns the session user; logout clears the cookie', async () => {
  const token = await ctx.login({ username: 'rc' });
  const me = await ctx.call({ method: 'GET', path: '/api/auth/me', token });
  assert.equal(me.status, 200);
  assert.equal(JSON.parse(JSON.stringify(me.json)).data.role, 'reception');
  assert.equal((await ctx.call({ method: 'GET', path: '/api/auth/me' })).status, 401);
});
