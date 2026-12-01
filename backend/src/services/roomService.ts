import { allocateRooms } from '../domain/allocation.js';
import { applyTransition } from '../domain/roomStateMachine.js';
import type { Room, RoomAction, User } from '../domain/types.js';
import { AppError } from '../errors/AppError.js';
import type { Publisher } from '../realtime/publisher.js';
import type { AuditRepository, RoomRepository, UserRepository } from '../repositories/types.js';

export function createRoomService(deps: { rooms: RoomRepository; users: UserRepository; audit: AuditRepository; publisher: Publisher }) {
  return {
    async listFor(input: { actor: User }): Promise<Room[]> {
      const all = await deps.rooms.list();
      if (input.actor.role !== 'housekeeper') return all;
      return all.filter((r) => r.assigneeId === input.actor.id && (r.status === 'dirty' || r.status === 'in_progress'));
    },

    async transition(input: { roomId: string; action: RoomAction; actor: User }): Promise<Room> {
      const room = await deps.rooms.findById({ id: input.roomId });
      if (room === null) throw new AppError({ message: 'Room not found', statusCode: 404 });
      const next = applyTransition({ room, action: input.action, actor: input.actor });
      const updated = await deps.rooms.updateIfStatus({ id: room.id, expectedStatus: room.status, status: next.status, assigneeId: next.assigneeId });
      if (updated === null) throw new AppError({ message: 'Room was changed by someone else; refresh and retry', statusCode: 409 });
      await deps.audit.append({ entry: { userId: input.actor.id, roomId: room.id, action: input.action, fromState: room.status, toState: updated.status } });
      deps.publisher.roomsChanged();
      return updated;
    },

    async autoAllocate(input: { actor: User }): Promise<{ assigned: number }> {
      const [rooms, users] = await Promise.all([deps.rooms.list(), deps.users.list()]);
      const housekeepers = users.filter((u) => u.role === 'housekeeper' && u.onShift);
      const unassigned = rooms.filter((r) => r.status === 'dirty' && r.assigneeId === null);
      const committed = rooms.filter((r) => (r.status === 'dirty' || r.status === 'in_progress') && r.assigneeId !== null);
      const assignments = allocateRooms({ unassigned, housekeepers, committed });
      for (const a of assignments) {
        await deps.rooms.assign({ id: a.roomId, assigneeId: a.userId });
        await deps.audit.append({ entry: { userId: input.actor.id, roomId: a.roomId, action: 'allocate', fromState: 'dirty', toState: 'dirty' } });
      }
      if (assignments.length > 0) deps.publisher.roomsChanged();
      return { assigned: assignments.length };
    },
  };
}
export type RoomService = ReturnType<typeof createRoomService>;
