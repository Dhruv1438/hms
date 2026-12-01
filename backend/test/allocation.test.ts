import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allocateRooms } from '../src/domain/allocation.js';
import { cleaningMinutes } from '../src/domain/types.js';
import { makeRoom, makeUser } from './helpers.js';

test('prefers housekeepers on the room\'s own floor', () => {
  const a = makeUser({ username: 'a', role: 'housekeeper', floors: [1] });
  const b = makeUser({ username: 'b', role: 'housekeeper', floors: [2] });
  const rooms = [makeRoom({ floor: 2 }), makeRoom({ floor: 1 })];
  const result = allocateRooms({ unassigned: rooms, housekeepers: [a, b], committed: [] });
  assert.equal(result.find((x) => x.roomId === rooms[0]?.id)?.userId, b.id);
  assert.equal(result.find((x) => x.roomId === rooms[1]?.id)?.userId, a.id);
});

test('priority rooms are allocated first and workload is balanced', () => {
  const a = makeUser({ username: 'a', role: 'housekeeper', floors: [1] });
  const b = makeUser({ username: 'b', role: 'housekeeper', floors: [1] });
  const rooms = Array.from({ length: 10 }, (_, i) => makeRoom({ tier: i % 3 === 0 ? 'suite' : 'standard', priority: i === 9 }));
  const result = allocateRooms({ unassigned: rooms, housekeepers: [a, b], committed: [] });
  assert.equal(result[0]?.roomId, rooms[9]?.id);
  const load = (id: string) => result.filter((x) => x.userId === id).reduce((sum, x) => sum + cleaningMinutes[rooms.find((r) => r.id === x.roomId)?.tier ?? 'standard'], 0);
  assert.ok(Math.abs(load(a.id) - load(b.id)) <= cleaningMinutes.suite);
});

test('existing committed work counts toward workload', () => {
  const a = makeUser({ username: 'a', role: 'housekeeper', floors: [1] });
  const b = makeUser({ username: 'b', role: 'housekeeper', floors: [1] });
  const busy = [makeRoom({ tier: 'suite', status: 'dirty', assigneeId: a.id }), makeRoom({ tier: 'suite', status: 'dirty', assigneeId: a.id })];
  const room = makeRoom();
  const [assignment] = allocateRooms({ unassigned: [room], housekeepers: [a, b], committed: busy });
  assert.equal(assignment?.userId, b.id);
});

test('returns nothing when nobody is on shift', () => {
  assert.deepEqual(allocateRooms({ unassigned: [makeRoom()], housekeepers: [], committed: [] }), []);
});
