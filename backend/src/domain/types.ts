export const roomStatuses = ['occupied', 'dirty', 'in_progress', 'clean', 'maintenance'] as const;
export type RoomStatus = (typeof roomStatuses)[number];

export const roomTiers = ['standard', 'deluxe', 'suite'] as const;
export type RoomTier = (typeof roomTiers)[number];

export const roles = ['housekeeper', 'supervisor', 'reception'] as const;
export type Role = (typeof roles)[number];

export const roomActions = ['checkout', 'start', 'finish', 'checkin', 'report_fault', 'resolve_fault'] as const;
export type RoomAction = (typeof roomActions)[number];

export const cleaningMinutes = {
  standard: 25,
  deluxe: 35,
  suite: 50,
} as const satisfies Record<RoomTier, number>;

export type Room = {
  readonly id: string;
  readonly roomNumber: string;
  readonly floor: number;
  readonly tier: RoomTier;
  readonly status: RoomStatus;
  readonly assigneeId: string | null;
  readonly priority: boolean;
  readonly checkoutAt: Date | null;
};

export type User = {
  readonly id: string;
  readonly username: string;
  readonly fullName: string;
  readonly passwordHash: string;
  readonly role: Role;
  readonly floors: readonly number[];
  readonly onShift: boolean;
};

export type AuditEntry = {
  readonly userId: string;
  readonly roomId: string | null;
  readonly action: string;
  readonly fromState: RoomStatus | null;
  readonly toState: RoomStatus | null;
};

export function findOption<T extends string>(input: { values: readonly T[]; value: unknown }): T | undefined {
  return input.values.find((v) => v === input.value);
}
