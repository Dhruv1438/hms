import type { AuditEntry, Room, RoomStatus, User } from '../domain/types.js';

export type RoomRepository = {
  list(): Promise<Room[]>;
  findById(input: { id: string }): Promise<Room | null>;
  // Compare-and-swap on status so two clients cannot both win the same transition.
  updateIfStatus(input: { id: string; expectedStatus: RoomStatus; status: RoomStatus; assigneeId: string | null }): Promise<Room | null>;
  assign(input: { id: string; assigneeId: string }): Promise<void>;
};

export type UserRepository = {
  findByUsername(input: { username: string }): Promise<User | null>;
  findById(input: { id: string }): Promise<User | null>;
  list(): Promise<User[]>;
};

export type AuditRepository = {
  append(input: { entry: AuditEntry }): Promise<void>;
  purgeOlderThan(input: { days: number }): Promise<number>;
};
