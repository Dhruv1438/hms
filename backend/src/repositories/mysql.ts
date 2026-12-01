import { randomUUID } from 'node:crypto';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { colBool, colDateOrNull, colNumber, colString, colStringOrNull } from '../db/columns.js';
import type { Db } from '../db/pool.js';
import { findOption, roles, roomStatuses, roomTiers } from '../domain/types.js';
import type { Room, RoomStatus, User } from '../domain/types.js';
import type { AuditRepository, RoomRepository, UserRepository } from './types.js';

const ROOM_COLUMNS = 'id, room_number, floor, tier, status, assignee_id, priority, checkout_at';
const USER_COLUMNS = 'id, username, full_name, password_hash, role, floors, on_shift';

function toRoom(row: RowDataPacket): Room {
  const tier = findOption({ values: roomTiers, value: colString({ row, key: 'tier' }) });
  const status = findOption({ values: roomStatuses, value: colString({ row, key: 'status' }) });
  if (tier === undefined || status === undefined) throw new Error('Unexpected room tier or status in database');
  return {
    id: colString({ row, key: 'id' }),
    roomNumber: colString({ row, key: 'room_number' }),
    floor: colNumber({ row, key: 'floor' }),
    tier,
    status,
    assigneeId: colStringOrNull({ row, key: 'assignee_id' }),
    priority: colBool({ row, key: 'priority' }),
    checkoutAt: colDateOrNull({ row, key: 'checkout_at' }),
  };
}

function toUser(row: RowDataPacket): User {
  const role = findOption({ values: roles, value: colString({ row, key: 'role' }) });
  if (role === undefined) throw new Error('Unexpected user role in database');
  const floors = colString({ row, key: 'floors' }).split(',').map((f) => Number.parseInt(f, 10)).filter((n) => Number.isInteger(n));
  return {
    id: colString({ row, key: 'id' }),
    username: colString({ row, key: 'username' }),
    fullName: colString({ row, key: 'full_name' }),
    passwordHash: colString({ row, key: 'password_hash' }),
    role,
    floors,
    onShift: colBool({ row, key: 'on_shift' }),
  };
}

export function createMysqlRoomRepository(input: { db: Db }): RoomRepository {
  const { db } = input;
  async function findById(arg: { id: string }): Promise<Room | null> {
    const [rows] = await db.execute<RowDataPacket[]>(`SELECT ${ROOM_COLUMNS} FROM rooms WHERE id = ?`, [arg.id]);
    const row = rows[0];
    return row === undefined ? null : toRoom(row);
  }
  return {
    async list() {
      const [rows] = await db.execute<RowDataPacket[]>(`SELECT ${ROOM_COLUMNS} FROM rooms ORDER BY room_number`);
      return rows.map(toRoom);
    },
    findById,
    async updateIfStatus(arg: { id: string; expectedStatus: RoomStatus; status: RoomStatus; assigneeId: string | null }) {
      const [result] = await db.execute<ResultSetHeader>(
        'UPDATE rooms SET status = ?, assignee_id = ? WHERE id = ? AND status = ?',
        [arg.status, arg.assigneeId, arg.id, arg.expectedStatus],
      );
      if (result.affectedRows === 0) return null;
      return findById({ id: arg.id });
    },
    async assign(arg) {
      await db.execute('UPDATE rooms SET assignee_id = ? WHERE id = ?', [arg.assigneeId, arg.id]);
    },
  };
}

export function createMysqlUserRepository(input: { db: Db }): UserRepository {
  const { db } = input;
  async function one(sql: string, params: string[]): Promise<User | null> {
    const [rows] = await db.execute<RowDataPacket[]>(sql, params);
    const row = rows[0];
    return row === undefined ? null : toUser(row);
  }
  return {
    findByUsername: ({ username }) => one(`SELECT ${USER_COLUMNS} FROM users WHERE username = ?`, [username]),
    findById: ({ id }) => one(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [id]),
    async list() {
      const [rows] = await db.execute<RowDataPacket[]>(`SELECT ${USER_COLUMNS} FROM users ORDER BY username`);
      return rows.map(toUser);
    },
  };
}

export function createMysqlAuditRepository(input: { db: Db }): AuditRepository {
  const { db } = input;
  return {
    async append({ entry }) {
      await db.execute(
        'INSERT INTO audit_logs (id, user_id, room_id, action, from_state, to_state) VALUES (?, ?, ?, ?, ?, ?)',
        [randomUUID(), entry.userId, entry.roomId, entry.action, entry.fromState, entry.toState],
      );
    },
    async purgeOlderThan({ days }) {
      const [result] = await db.execute<ResultSetHeader>('DELETE FROM audit_logs WHERE created_at < (UTC_TIMESTAMP() - INTERVAL ? DAY)', [days]);
      return result.affectedRows;
    },
  };
}
