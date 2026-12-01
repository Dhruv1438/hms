import { roles, roomStatuses, roomTiers } from './types';
import type { Housekeeper, Room, SessionUser } from './types';

// API responses are untrusted: map them into app types with runtime checks, never casts.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function pick<T extends string>(input: { values: readonly T[]; value: unknown }): T | undefined {
  return input.values.find((v) => v === input.value);
}

export function parseSessionUser(value: unknown): SessionUser | null {
  if (!isRecord(value)) return null;
  const role = pick({ values: roles, value: value['role'] });
  const { id, username, fullName } = value;
  if (typeof id !== 'string' || typeof username !== 'string' || typeof fullName !== 'string' || role === undefined) return null;
  return { id, username, fullName, role };
}

function parseRoom(value: unknown): Room | null {
  if (!isRecord(value)) return null;
  const tier = pick({ values: roomTiers, value: value['tier'] });
  const status = pick({ values: roomStatuses, value: value['status'] });
  const { id, roomNumber, floor, assigneeId, priority } = value;
  if (typeof id !== 'string' || typeof roomNumber !== 'string' || typeof floor !== 'number') return null;
  if (tier === undefined || status === undefined || typeof priority !== 'boolean') return null;
  if (assigneeId !== null && typeof assigneeId !== 'string') return null;
  return { id, roomNumber, floor, tier, status, assigneeId, priority };
}

function itemsOf(value: unknown): unknown[] {
  if (!isRecord(value)) return [];
  const items = value['items'];
  return Array.isArray(items) ? items : [];
}

export function parseRooms(value: unknown): Room[] {
  return itemsOf(value).flatMap((item) => {
    const room = parseRoom(item);
    return room === null ? [] : [room];
  });
}

export function parseHousekeepers(value: unknown): Housekeeper[] {
  return itemsOf(value).flatMap((item) => {
    if (!isRecord(item)) return [];
    const { id, username, fullName, floors, onShift } = item;
    if (typeof id !== 'string' || typeof username !== 'string' || typeof fullName !== 'string' || typeof onShift !== 'boolean' || !Array.isArray(floors)) return [];
    return [{ id, username, fullName, onShift, floors: floors.filter((f): f is number => typeof f === 'number') }];
  });
}

export function parseRoomEnvelope(value: unknown): Room | null {
  return isRecord(value) ? parseRoom(value['data']) : null;
}

export function dataOf(value: unknown): unknown {
  return isRecord(value) ? value['data'] : undefined;
}

export function errorMessageOf(value: unknown): string {
  if (isRecord(value) && isRecord(value['error']) && typeof value['error']['message'] === 'string') return value['error']['message'];
  return 'Something went wrong';
}
