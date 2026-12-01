import express from 'express';
import type { Express } from 'express';
import { roomActions } from '../domain/types.js';
import type { Room } from '../domain/types.js';
import type { UserRepository } from '../repositories/types.js';
import type { AuthService } from '../services/authService.js';
import type { RoomService } from '../services/roomService.js';
import type { TokenService } from '../services/tokenService.js';
import { readEnum, readString } from '../utils/validate.js';
import { sendNoContent, sendSuccess } from '../utils/response.js';
import { clearedSessionCookie, sessionCookie } from './cookies.js';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { createAuthenticate, getActor, requireRole } from './authContext.js';
import { errorHandler, notFoundHandler } from './errorHandler.js';

function toRoomDto(room: Room) {
  return {
    id: room.id,
    roomNumber: room.roomNumber,
    floor: room.floor,
    tier: room.tier,
    status: room.status,
    assigneeId: room.assigneeId,
    priority: room.priority,
    checkoutAt: room.checkoutAt?.toISOString() ?? null,
  };
}

export function createApp(deps: { auth: AuthService; rooms: RoomService; tokens: TokenService; users: UserRepository; secureCookies: boolean; staticDir: string | null }): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb', type: 'application/json' }));

  // Socket.IO answers /socket.io requests itself on the same HTTP server; Express must not also respond.
  app.use('/socket.io', () => {});

  const authenticate = createAuthenticate({ tokens: deps.tokens, users: deps.users });

  app.post('/api/auth/login', async (req, res) => {
    const username = readString({ source: req.body, name: 'username', rule: { type: 'string', min: 1, max: 64 } });
    const password = readString({ source: req.body, name: 'password', rule: { type: 'string', min: 1, max: 128 } });
    const { token, user } = await deps.auth.login({ username, password });
    res.setHeader('Set-Cookie', sessionCookie({ token, secure: deps.secureCookies }));
    sendSuccess({ res, status: 200, data: user });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.setHeader('Set-Cookie', clearedSessionCookie({ secure: deps.secureCookies }));
    sendNoContent({ res });
  });

  app.get('/api/auth/me', authenticate, (req, res) => {
    const { id, username, fullName, role } = getActor({ req });
    sendSuccess({ res, status: 200, data: { id, username, fullName, role } });
  });

  app.get('/api/rooms', authenticate, async (req, res) => {
    const rooms = await deps.rooms.listFor({ actor: getActor({ req }) });
    sendSuccess({ res, status: 200, data: { items: rooms.map(toRoomDto) } });
  });

  app.post('/api/rooms/:id/transitions', authenticate, async (req, res) => {
    const roomId = readString({ source: { id: req.params['id'] }, name: 'id', rule: { type: 'uuid' } });
    const action = readEnum({ source: req.body, name: 'action', values: roomActions });
    const room = await deps.rooms.transition({ roomId, action, actor: getActor({ req }) });
    sendSuccess({ res, status: 200, data: toRoomDto(room) });
  });

  app.get('/api/staff', authenticate, requireRole({ roles: ['supervisor'] }), async (_req, res) => {
    const users = await deps.users.list();
    const items = users.filter((u) => u.role === 'housekeeper').map((u) => ({ id: u.id, username: u.username, fullName: u.fullName, floors: u.floors, onShift: u.onShift }));
    sendSuccess({ res, status: 200, data: { items } });
  });

  app.post('/api/allocations', authenticate, requireRole({ roles: ['supervisor'] }), async (req, res) => {
    sendSuccess({ res, status: 201, data: await deps.rooms.autoAllocate({ actor: getActor({ req }) }) });
  });

  if (deps.staticDir !== null && existsSync(deps.staticDir)) {
    const staticDir = deps.staticDir;
    app.use(express.static(staticDir));
    app.get(/^\/(?!api\/|socket\.io\/).*/, (_req, res) => { res.sendFile(path.join(staticDir, 'index.html')); });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
