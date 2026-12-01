import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyTransition } from '../src/domain/roomStateMachine.js';
import { AppError } from '../src/errors/AppError.js';
import { makeRoom, makeUser } from './helpers.js';

const hk = makeUser({ username: 'hk', role: 'housekeeper' });
const other = makeUser({ username: 'hk2', role: 'housekeeper' });
const reception = makeUser({ username: 'rc', role: 'reception' });
const supervisor = makeUser({ username: 'sv', role: 'supervisor' });

function statusOf(fn: () => unknown): number | null {
  try { fn(); return null; } catch (e) { return e instanceof AppError ? e.statusCode : -1; }
}

test('dirty -> in_progress -> clean by the assignee', () => {
  const dirty = makeRoom({ status: 'dirty', assigneeId: hk.id });
  const started = applyTransition({ room: dirty, action: 'start', actor: hk });
  assert.deepEqual(started, { status: 'in_progress', assigneeId: hk.id });
  const finished = applyTransition({ room: { ...dirty, ...started }, action: 'finish', actor: hk });
  assert.deepEqual(finished, { status: 'clean', assigneeId: null });
});

test('skipping in_progress is rejected with 400', () => {
  const room = makeRoom({ status: 'dirty', assigneeId: hk.id });
  assert.equal(statusOf(() => applyTransition({ room, action: 'finish', actor: hk })), 400);
});

test('reception can only check in to a clean room', () => {
  for (const status of ['dirty', 'in_progress', 'maintenance', 'occupied'] as const) {
    assert.equal(statusOf(() => applyTransition({ room: makeRoom({ status }), action: 'checkin', actor: reception })), 400);
  }
  assert.equal(applyTransition({ room: makeRoom({ status: 'clean' }), action: 'checkin', actor: reception }).status, 'occupied');
});

test('housekeeper cannot act on a room assigned to someone else', () => {
  const room = makeRoom({ status: 'dirty', assigneeId: other.id });
  assert.equal(statusOf(() => applyTransition({ room, action: 'start', actor: hk })), 403);
  assert.equal(statusOf(() => applyTransition({ room, action: 'report_fault', actor: hk })), 403);
});

test('wrong role is rejected with 403', () => {
  assert.equal(statusOf(() => applyTransition({ room: makeRoom({ status: 'occupied' }), action: 'checkout', actor: hk })), 403);
  assert.equal(statusOf(() => applyTransition({ room: makeRoom({ status: 'maintenance' }), action: 'resolve_fault', actor: hk })), 403);
});

test('fault moves room to maintenance and clears the assignee; supervisor resolves it', () => {
  const room = makeRoom({ status: 'in_progress', assigneeId: hk.id });
  const fault = applyTransition({ room, action: 'report_fault', actor: hk });
  assert.deepEqual(fault, { status: 'maintenance', assigneeId: null });
  const resolved = applyTransition({ room: { ...room, ...fault }, action: 'resolve_fault', actor: supervisor });
  assert.equal(resolved.status, 'dirty');
});
