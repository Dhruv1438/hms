import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { roles } from '../domain/types.js';
import { findOption } from '../domain/types.js';
import type { UserRepository } from '../repositories/types.js';
import type { TokenService } from '../services/tokenService.js';
import { readCookie, SESSION_COOKIE } from '../http/cookies.js';
import type { Publisher } from './publisher.js';

export function attachSocket(input: { httpServer: HttpServer; tokens: TokenService; users: UserRepository }): { publisher: Publisher; close(): Promise<void> } {
  const io = new Server(input.httpServer);

  io.use(async (socket, next) => {
    const token = readCookie({ header: socket.handshake.headers.cookie, name: SESSION_COOKIE });
    const verified = token === null ? null : input.tokens.verify({ token });
    const user = verified === null ? null : await input.users.findById({ id: verified.userId });
    if (user === null) { next(new Error('Authentication required')); return; }
    const role = findOption({ values: roles, value: user.role });
    if (role === undefined) { next(new Error('Authentication required')); return; }
    await socket.join(`role:${role}`);
    next();
  });

  return {
    publisher: {
      roomsChanged() {
        for (const role of roles) io.to(`role:${role}`).emit('rooms:changed');
      },
    },
    close: () => new Promise((resolve) => { void io.close(() => resolve()); }),
  };
}
