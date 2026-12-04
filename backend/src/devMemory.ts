// Local demo server on in-memory data (no MySQL needed). Never for production.
import { createServer } from 'node:http';
import path from 'node:path';
import process from 'node:process';
import { requireVar } from './config/env.js';
import { createSeedRooms, createSeedUsers } from './db/fixtures.js';
import { createApp } from './http/app.js';
import { attachSocket } from './realtime/socket.js';
import { createMemoryAuditRepository, createMemoryRoomRepository, createMemoryUserRepository } from './repositories/memory.js';
import { createAuthService } from './services/authService.js';
import { createRoomService } from './services/roomService.js';
import { createTokenService } from './services/tokenService.js';
import { logger } from './utils/logger.js';

if (process.env['NODE_ENV'] === 'production') throw new Error('devMemory must not run in production');

const seedUsers = createSeedUsers();
const users = createMemoryUserRepository({ users: seedUsers });
const rooms = createMemoryRoomRepository({ rooms: createSeedRooms({ users: seedUsers, now: new Date() }) });
const audit = createMemoryAuditRepository();
const tokens = createTokenService({ secret: requireVar('JWT_SECRET') });
const httpServer = createServer();
const socket = attachSocket({ httpServer, tokens, users });
const roomService = createRoomService({ rooms, users, audit, publisher: socket.publisher });
httpServer.on('request', createApp({
  auth: createAuthService({ users, tokens }), rooms: roomService, tokens, users,
  secureCookies: false, staticDir: path.resolve(import.meta.dirname, '../../frontend/dist'),
}));
httpServer.listen(Number.parseInt(requireVar('PORT'), 10), () => logger.info({ message: 'HMS demo (in-memory) listening' }));
