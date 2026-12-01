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
  const make = (input: { fullName: string; role: User['role']; floors: readonly number[] }): User => ({
    id: randomUUID(),
    username: input.fullName.toLowerCase().replace(' ', '.'),
    fullName: input.fullName,
    passwordHash,
    role: input.role,
    floors: input.floors,
    onShift: true,
  });
  return [
    make({ fullName: 'Anita Patel', role: 'housekeeper', floors: [1] }), make({ fullName: 'Rahul Shah', role: 'housekeeper', floors: [1] }),
    make({ fullName: 'Meera Rao', role: 'housekeeper', floors: [2] }), make({ fullName: 'Imran Khan', role: 'housekeeper', floors: [2] }),
    make({ fullName: 'Sneha Joshi', role: 'housekeeper', floors: [3] }), make({ fullName: 'Karan Mehta', role: 'housekeeper', floors: [3] }),
    make({ fullName: 'Priya Nair', role: 'supervisor', floors: [1, 2, 3] }), make({ fullName: 'Arjun Desai', role: 'reception', floors: [1, 2, 3] }),
  ];
}
