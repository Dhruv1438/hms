import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import type { RowDataPacket } from 'mysql2/promise';
import { requireVar } from '../config/env.js';
import { colString } from './columns.js';
import { logger } from '../utils/logger.js';

const migrationsDir = path.resolve(import.meta.dirname, '../../../db/migrations');

const connection = await mysql.createConnection({ uri: requireVar('DATABASE_URL'), multipleStatements: true });
try {
  await connection.query('CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(128) NOT NULL PRIMARY KEY, applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)');
  const [applied] = await connection.query<RowDataPacket[]>('SELECT name FROM schema_migrations');
  const done = new Set(applied.map((row) => colString({ row, key: 'name' })));
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    if (done.has(file)) continue;
    await connection.query(await readFile(path.join(migrationsDir, file), 'utf8'));
    await connection.query('INSERT INTO schema_migrations (name) VALUES (?)', [file]);
    logger.info({ message: 'Applied migration', context: { file } });
  }
  logger.info({ message: 'Migrations up to date' });
} finally {
  await connection.end();
}
