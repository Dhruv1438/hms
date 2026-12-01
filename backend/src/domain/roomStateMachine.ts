import { AppError } from '../errors/AppError.js';
import type { Role, Room, RoomAction, RoomStatus, User } from './types.js';

type Rule = {
  readonly from: readonly RoomStatus[];
  readonly to: RoomStatus;
  readonly roles: readonly Role[];
  readonly requiresOwnership: boolean;
};

const rules = {
  checkout: { from: ['occupied'], to: 'dirty', roles: ['reception', 'supervisor'], requiresOwnership: false },
  start: { from: ['dirty'], to: 'in_progress', roles: ['housekeeper'], requiresOwnership: true },
  finish: { from: ['in_progress'], to: 'clean', roles: ['housekeeper'], requiresOwnership: true },
  checkin: { from: ['clean'], to: 'occupied', roles: ['reception'], requiresOwnership: false },
  report_fault: { from: ['dirty', 'in_progress', 'clean'], to: 'maintenance', roles: ['housekeeper', 'supervisor'], requiresOwnership: false },
  resolve_fault: { from: ['maintenance'], to: 'dirty', roles: ['supervisor'], requiresOwnership: false },
} as const satisfies Record<RoomAction, Rule>;

export type Transition = {
  readonly status: RoomStatus;
  readonly assigneeId: string | null;
};

function describeBlock(input: { action: RoomAction; status: RoomStatus }): string {
  if (input.action === 'checkin') return `Room cannot be checked in while it is ${input.status.replace('_', ' ')}`;
  return `Action "${input.action}" is not allowed while the room is ${input.status.replace('_', ' ')}`;
}

export function applyTransition(input: { room: Room; action: RoomAction; actor: User }): Transition {
  const { room, action, actor } = input;
  const rule: Rule = rules[action];

  if (!rule.roles.includes(actor.role)) {
    throw new AppError({ message: 'You are not allowed to perform this action', statusCode: 403 });
  }
  if (!rule.from.includes(room.status)) {
    throw new AppError({ message: describeBlock({ action, status: room.status }), statusCode: 400 });
  }
  if (rule.requiresOwnership && room.assigneeId !== actor.id) {
    throw new AppError({ message: 'This room is not assigned to you', statusCode: 403 });
  }
  if (action === 'report_fault' && actor.role === 'housekeeper' && room.assigneeId !== actor.id) {
    throw new AppError({ message: 'This room is not assigned to you', statusCode: 403 });
  }

  // Only a room being cleaned keeps its assignee; faults and completed rooms leave the queue.
  return { status: rule.to, assigneeId: rule.to === 'in_progress' ? room.assigneeId : null };
}
