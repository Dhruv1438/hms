import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { createServer } from 'node:http';
import bcrypt from 'bcryptjs';
import type { Room, User } from '../src/domain/types.js';
import { SESSION_COOKIE } from '../src/http/cookies.js';
import { createApp } from '../src/http/app.js';
import { noopPublisher } from '../src/realtime/publisher.js';
import { createMemoryAuditRepository, createMemoryRoomRepository, createMemoryUserRepository } from '../src/repositories/memory.js';
import { createAuthService } from '../src/services/authService.js';
import { createRoomService } from '../src/services/roomService.js';
import { createTokenService } from '../src/services/tokenService.js';

export const PASSWORD = 'test-password-123';

export function makeUser(input: { username: string; role: User['role']; floors?: readonly number[] }): User {
  return { id: randomUUID(), username: input.username, fullName: input.username, passwordHash: bcrypt.hashSync(PASSWORD, 4), role: input.role, floors: input.floors ?? [1], onShift: true };
}

export function makeRoom(input: Partial<Room> = {}): Room {
  return { id: randomUUID(), roomNumber: '101', floor: 1, tier: 'standard', status: 'dirty', assigneeId: null, priority: false, checkoutAt: null, ...input };
}

export async function startApp(input: { users: User[]; rooms: Room[] }) {
  const users = createMemoryUserRepository({ users: input.users });
  const rooms = createMemoryRoomRepository({ rooms: input.rooms });
  const audit = createMemoryAuditRepository();
  const tokens = createTokenService({ secret: 'x'.repeat(40) });
  const roomService = createRoomService({ rooms, users, audit, publisher: noopPublisher });
  const app = createApp({ auth: createAuthService({ users, tokens }), rooms: roomService, tokens, users, secureCookies: false, staticDir: null });
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('no address');
  const base = `http://127.0.0.1:${(address satisfies AddressInfo).port}`;

  async function call(req: { method: string; path: string; token?: string; body?: unknown }): Promise<{ status: number; json: unknown }> {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (req.token !== undefined) headers['cookie'] = `${SESSION_COOKIE}=${req.token}`;
    const res = await fetch(base + req.path, { method: req.method, headers, ...(req.body === undefined ? {} : { body: JSON.stringify(req.body) }) });
    return { status: res.status, json: await res.json() };
  }
  async function login(input: { username: string }): Promise<string> {
    const res = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: input.username, password: PASSWORD }) });
    const cookie = res.headers.get('set-cookie') ?? '';
    const match = new RegExp(`${SESSION_COOKIE}=([^;]+)`).exec(cookie);
    if (match?.[1] === undefined) throw new Error('no session cookie');
    if (!/HttpOnly/i.test(cookie) || !/SameSite=Strict/i.test(cookie)) throw new Error('cookie flags missing');
    return match[1];
  }
  return { call, login, audit, rooms, close: () => new Promise<void>((resolve) => server.close(() => resolve())) };
}
