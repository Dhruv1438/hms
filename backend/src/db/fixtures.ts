import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Room, RoomTier, User } from '../domain/types.js';

// Demo fixtures: used by the seed script (non-production) and by tests.
const tiersPerFloor: readonly RoomTier[] = [...Array<RoomTier>(18).fill('standard'), ...Array<RoomTier>(9).fill('deluxe'), ...Array<RoomTier>(3).fill('suite')];

type Staff = { fullName: string; role: User['role']; floors: readonly number[] };
const staff: readonly Staff[] = [
  { fullName: 'Anita Patel', role: 'housekeeper', floors: [1] }, { fullName: 'Rahul Shah', role: 'housekeeper', floors: [1] },
  { fullName: 'Meera Rao', role: 'housekeeper', floors: [2] }, { fullName: 'Imran Khan', role: 'housekeeper', floors: [2] },
  { fullName: 'Sneha Joshi', role: 'housekeeper', floors: [3] }, { fullName: 'Karan Mehta', role: 'housekeeper', floors: [3] },
  { fullName: 'Priya Nair', role: 'supervisor', floors: [1, 2, 3] }, { fullName: 'Arjun Desai', role: 'reception', floors: [1, 2, 3] },
];

// Demo logins are easy to remember: username = first name, password = firstname@123 (e.g. anita / anita@123).
export function createSeedUsers(): User[] {
  return staff.map((s) => {
    const first = s.fullName.split(' ')[0]?.toLowerCase() ?? s.fullName.toLowerCase();
    return { id: randomUUID(), username: first, fullName: s.fullName, passwordHash: bcrypt.hashSync(`${first}@123`, 10), role: s.role, floors: s.floors, onShift: true };
  });
}

// A realistic mid-morning snapshot: each floor has a mix of every status so every screen has something to show.
const statusCycle: readonly Room['status'][] = ['clean', 'occupied', 'dirty', 'occupied', 'in_progress', 'occupied', 'dirty', 'clean', 'occupied', 'occupied'];
const maintenanceRooms: ReadonlySet<string> = new Set(['215', '322']);

export function createSeedRooms(input: { users: readonly User[]; now: Date }): Room[] {
  const rooms: Room[] = [];
  for (let floor = 1; floor <= 3; floor += 1) {
    const crew = input.users.filter((u) => u.role === 'housekeeper' && u.floors.includes(floor));
    tiersPerFloor.forEach((tier, index) => {
      const roomNumber = `${floor}${String(index + 1).padStart(2, '0')}`;
      const cycle = statusCycle[index % statusCycle.length] ?? 'occupied';
      const status = maintenanceRooms.has(roomNumber) ? 'maintenance' : cycle;
      const slot = index % 10;
      const worker = crew[(Math.floor(index / 10) + slot) % Math.max(crew.length, 1)];
      const assigned = (status === 'in_progress' || (status === 'dirty' && slot === 6)) && worker !== undefined;
      const minutesAgo = 20 + ((index * 7 + floor * 11) % 70);
      rooms.push({
        id: randomUUID(),
        roomNumber,
        floor,
        tier,
        status,
        assigneeId: assigned ? worker.id : null,
        priority: status === 'dirty' && slot === 2 && index % 20 === 2,
        checkoutAt: status === 'dirty' || status === 'in_progress' ? new Date(input.now.getTime() - minutesAgo * 60_000) : null,
      });
    });
  }
  return rooms;
}
