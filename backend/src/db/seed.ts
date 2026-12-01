import process from 'node:process';
import type { RowDataPacket } from 'mysql2/promise';
import { requireVar } from '../config/env.js';
import { colNumber } from './columns.js';
import { createSeedRooms, createSeedUsers } from './fixtures.js';
import { createDbPool } from './pool.js';
import { logger } from '../utils/logger.js';

if (process.env['NODE_ENV'] === 'production') throw new Error('Refusing to seed demo data in production');

const db = createDbPool({ url: requireVar('DATABASE_URL') });
try {
  const [counts] = await db.execute<RowDataPacket[]>('SELECT COUNT(*) AS n FROM users');
  const existing = counts[0] === undefined ? 0 : colNumber({ row: counts[0], key: 'n' });
  if (existing > 0) {
    logger.info({ message: 'Seed skipped: database already has users' });
  } else {
    for (const u of createSeedUsers({ password: requireVar('SEED_PASSWORD') })) {
      await db.execute('INSERT INTO users (id, username, full_name, password_hash, role, floors, on_shift) VALUES (?, ?, ?, ?, ?, ?, ?)', [u.id, u.username, u.fullName, u.passwordHash, u.role, u.floors.join(','), u.onShift]);
    }
    for (const r of createSeedRooms()) {
      await db.execute('INSERT INTO rooms (id, room_number, floor, tier, status, assignee_id, priority, checkout_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [r.id, r.roomNumber, r.floor, r.tier, r.status, r.assigneeId, r.priority, r.checkoutAt]);
    }
    logger.info({ message: 'Seeded demo staff and 90 rooms' });
  }
} finally {
  await db.end();
}
