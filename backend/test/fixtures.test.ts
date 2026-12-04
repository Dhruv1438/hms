import assert from 'node:assert/strict';
import { test } from 'node:test';
import bcrypt from 'bcryptjs';
import { createSeedRooms, createSeedUsers } from '../src/db/fixtures.js';

test('demo logins use first name and firstname@123', () => {
  const users = createSeedUsers();
  assert.equal(users.length, 8);
  for (const u of users) {
    assert.equal(u.username, u.fullName.split(' ')[0]?.toLowerCase());
    assert.ok(bcrypt.compareSync(`${u.username}@123`, u.passwordHash));
  }
});

test('demo rooms cover every status and assignments belong to on-floor housekeepers', () => {
  const users = createSeedUsers();
  const rooms = createSeedRooms({ users, now: new Date('2026-01-01T09:00:00Z') });
  assert.equal(rooms.length, 90);
  const statuses = new Set(rooms.map((r) => r.status));
  for (const s of ['occupied', 'dirty', 'in_progress', 'clean', 'maintenance']) assert.ok(statuses.has(s as never), s);
  for (const r of rooms.filter((x) => x.assigneeId !== null)) {
    const u = users.find((x) => x.id === r.assigneeId);
    assert.ok(u !== undefined && u.floors.includes(r.floor));
  }
  assert.ok(rooms.some((r) => r.priority));
});
