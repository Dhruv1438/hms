import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Room, RoomTier, User } from '../domain/types.js';

// Demo fixtures: used by the seed script (non-production) and by tests.
const tiersPerFloor: readonly RoomTier[] = [...Array<RoomTier>(18).fill('standard'), ...Array<RoomTier>(9).fill('deluxe'), ...Array<RoomTier>(3).fill('suite')];

export function createSeedRooms(): Room[] {
  const rooms: Room[] = [];
  for (let floor = 1; floor <= 3; floor += 1) {
    tiersPerFloor.forEach((tier, index) => {
      rooms.push({
        id: randomUUID(),
        roomNumber: `${floor}${String(index + 1).padStart(2, '0')}`,
        floor,
        tier,
        status: index % 3 === 0 ? 'clean' : 'occupied',
        assigneeId: null,
        priority: false,
        checkoutAt: null,
      });
    });
  }
  return rooms;
}

export function createSeedUsers(input: { password: string }): User[] {
  const passwordHash = bcrypt.hashSync(input.password, 10);
  const make = (username: string, role: User['role'], floors: readonly number[]): User => ({ id: randomUUID(), username, passwordHash, role, floors, onShift: true });
  return [
    make('hk1', 'housekeeper', [1]), make('hk2', 'housekeeper', [1]),
    make('hk3', 'housekeeper', [2]), make('hk4', 'housekeeper', [2]),
    make('hk5', 'housekeeper', [3]), make('hk6', 'housekeeper', [3]),
    make('supervisor1', 'supervisor', [1, 2, 3]), make('reception1', 'reception', [1, 2, 3]),
  ];
}
