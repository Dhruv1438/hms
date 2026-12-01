import { createServer } from 'node:http';
import path from 'node:path';
import process from 'node:process';
import { loadEnv } from './config/env.js';
import { createDbPool } from './db/pool.js';
import { createApp } from './http/app.js';
import { attachSocket } from './realtime/socket.js';
import { createMysqlAuditRepository, createMysqlRoomRepository, createMysqlUserRepository } from './repositories/mysql.js';
import { createAuthService } from './services/authService.js';
import { createRoomService } from './services/roomService.js';
import { createTokenService } from './services/tokenService.js';
import { logger } from './utils/logger.js';

const AUDIT_RETENTION_DAYS = 90;
const PURGE_INTERVAL_MS = 24 * 60 * 60 * 1000;

const env = loadEnv();
const db = createDbPool({ url: env.databaseUrl });
await db.query('SELECT 1'); // fail fast if DATABASE_URL is unreachable

const users = createMysqlUserRepository({ db });
const rooms = createMysqlRoomRepository({ db });
const audit = createMysqlAuditRepository({ db });
const tokens = createTokenService({ secret: env.jwtSecret });

const httpServer = createServer();
const socket = attachSocket({ httpServer, tokens, users });
const roomService = createRoomService({ rooms, users, audit, publisher: socket.publisher });
const app = createApp({
  auth: createAuthService({ users, tokens }),
  rooms: roomService,
  tokens,
  users,
  secureCookies: env.nodeEnv === 'production',
  staticDir: path.resolve(import.meta.dirname, '../../frontend/dist'),
});
httpServer.on('request', app);
httpServer.listen(env.port, () => logger.info({ message: 'HMS backend listening', context: { port: env.port } }));

async function purgeAudit(): Promise<void> {
  const removed = await audit.purgeOlderThan({ days: AUDIT_RETENTION_DAYS });
  logger.info({ message: 'Audit retention purge', context: { removed } });
}
void purgeAudit();
const purgeTimer = setInterval(() => { void purgeAudit(); }, PURGE_INTERVAL_MS);

let shuttingDown = false;
async function shutdown(input: { reason: string; exitCode: number }): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ message: 'Shutting down', context: { reason: input.reason } });
  clearInterval(purgeTimer);
  const forceExit = setTimeout(() => process.exit(1), 10_000);
  forceExit.unref();
  await socket.close();
  httpServer.close(() => { void db.end().finally(() => process.exit(input.exitCode)); });
}

process.on('SIGTERM', () => { void shutdown({ reason: 'SIGTERM', exitCode: 0 }); });
process.on('SIGINT', () => { void shutdown({ reason: 'SIGINT', exitCode: 0 }); });
process.on('unhandledRejection', (reason) => {
  logger.error({ message: 'unhandledRejection', context: { detail: reason instanceof Error ? (reason.stack ?? reason.message) : 'unknown' } });
  void shutdown({ reason: 'unhandledRejection', exitCode: 1 });
});
process.on('uncaughtException', (error) => {
  logger.error({ message: 'uncaughtException', context: { detail: error.stack ?? error.message } });
  void shutdown({ reason: 'uncaughtException', exitCode: 1 });
});
