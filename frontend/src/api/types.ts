export const roles = ['housekeeper', 'supervisor', 'reception'] as const;
export type Role = (typeof roles)[number];

export const roomStatuses = ['occupied', 'dirty', 'in_progress', 'clean', 'maintenance'] as const;
export type RoomStatus = (typeof roomStatuses)[number];

export const roomTiers = ['standard', 'deluxe', 'suite'] as const;
export type RoomTier = (typeof roomTiers)[number];

export const roomActions = ['checkout', 'start', 'finish', 'checkin', 'report_fault', 'resolve_fault'] as const;
export type RoomAction = (typeof roomActions)[number];

export const cleaningMinutes = { standard: 25, deluxe: 35, suite: 50 } as const satisfies Record<RoomTier, number>;

export type SessionUser = { id: string; username: string; fullName: string; role: Role };
export type Room = { id: string; roomNumber: string; floor: number; tier: RoomTier; status: RoomStatus; assigneeId: string | null; priority: boolean };
export type Housekeeper = { id: string; username: string; fullName: string; floors: number[]; onShift: boolean };
