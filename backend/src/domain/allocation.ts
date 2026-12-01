import { cleaningMinutes } from './types.js';
import type { Room, User } from './types.js';

export type Assignment = { readonly roomId: string; readonly userId: string };

const OWN_FLOOR_BONUS = -10;
const OUT_OF_ZONE_PENALTY = 40;

export function floorAdjustment(input: { housekeeper: User; room: Room }): number {
  const { floors } = input.housekeeper;
  if (!floors.includes(input.room.floor)) return OUT_OF_ZONE_PENALTY;
  return floors.length === 1 ? OWN_FLOOR_BONUS : 0;
}

// Greedy heuristic: S(h, r) = W(h) + Z(h, r); lowest score wins, ties go to the first housekeeper.
export function allocateRooms(input: {
  unassigned: readonly Room[];
  housekeepers: readonly User[];
  committed: readonly Room[];
}): Assignment[] {
  const { housekeepers } = input;
  if (housekeepers.length === 0) return [];

  const workload = new Map<string, number>(housekeepers.map((h) => [h.id, 0]));
  for (const room of input.committed) {
    if (room.assigneeId === null) continue;
    const current = workload.get(room.assigneeId);
    if (current !== undefined) workload.set(room.assigneeId, current + cleaningMinutes[room.tier]);
  }

  const queue = [...input.unassigned].sort((a, b) => {
    if (a.priority !== b.priority) return a.priority ? -1 : 1;
    return (a.checkoutAt?.getTime() ?? Number.MAX_SAFE_INTEGER) - (b.checkoutAt?.getTime() ?? Number.MAX_SAFE_INTEGER);
  });

  const assignments: Assignment[] = [];
  for (const room of queue) {
    let best: { user: User; score: number } | null = null;
    for (const housekeeper of housekeepers) {
      const score = (workload.get(housekeeper.id) ?? 0) + floorAdjustment({ housekeeper, room });
      if (best === null || score < best.score) best = { user: housekeeper, score };
    }
    if (best === null) continue;
    assignments.push({ roomId: room.id, userId: best.user.id });
    workload.set(best.user.id, (workload.get(best.user.id) ?? 0) + cleaningMinutes[room.tier]);
  }
  return assignments;
}
