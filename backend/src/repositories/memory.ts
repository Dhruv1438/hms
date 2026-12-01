// In-memory adapters for tests and local development only. Production needs the MySQL adapters.
import type { AuditEntry, Room, User } from '../domain/types.js';
import type { AuditRepository, RoomRepository, UserRepository } from './types.js';

export function createMemoryRoomRepository(input: { rooms: readonly Room[] }): RoomRepository {
  const store = new Map<string, Room>(input.rooms.map((r) => [r.id, r]));
  return {
    async list() { return [...store.values()]; },
    async findById({ id }) { return store.get(id) ?? null; },
    async updateIfStatus({ id, expectedStatus, status, assigneeId }) {
      const current = store.get(id);
      if (current === undefined || current.status !== expectedStatus) return null;
      const next: Room = { ...current, status, assigneeId };
      store.set(id, next);
      return next;
    },
    async assign({ id, assigneeId }) {
      const current = store.get(id);
      if (current !== undefined) store.set(id, { ...current, assigneeId });
    },
  };
}

export function createMemoryUserRepository(input: { users: readonly User[] }): UserRepository {
  return {
    async findByUsername({ username }) { return input.users.find((u) => u.username === username) ?? null; },
    async findById({ id }) { return input.users.find((u) => u.id === id) ?? null; },
    async list() { return [...input.users]; },
  };
}

export function createMemoryAuditRepository(): AuditRepository & { entries: AuditEntry[] } {
  const entries: AuditEntry[] = [];
  return { entries, async append({ entry }) { entries.push(entry); }, async purgeOlderThan() { return 0; } };
}
