import { apiRequest } from './client';
import { dataOf, parseHousekeepers, parseRoomEnvelope, parseRooms, parseSessionUser } from './parse';
import type { Housekeeper, Room, RoomAction, SessionUser } from './types';

export async function fetchMe(): Promise<SessionUser | null> {
  try {
    return parseSessionUser(dataOf(await apiRequest({ method: 'GET', path: '/api/auth/me', skipUnauthorizedHandler: true })));
  } catch {
    return null;
  }
}

export async function login(input: { username: string; password: string }): Promise<SessionUser | null> {
  const json = await apiRequest({ method: 'POST', path: '/api/auth/login', body: input, skipUnauthorizedHandler: true });
  return parseSessionUser(dataOf(json));
}

export async function logout(): Promise<void> {
  await apiRequest({ method: 'POST', path: '/api/auth/logout', skipUnauthorizedHandler: true });
}

export async function fetchRooms(): Promise<Room[]> {
  return parseRooms(dataOf(await apiRequest({ method: 'GET', path: '/api/rooms' })));
}

export async function fetchHousekeepers(): Promise<Housekeeper[]> {
  return parseHousekeepers(dataOf(await apiRequest({ method: 'GET', path: '/api/staff' })));
}

export async function transitionRoom(input: { roomId: string; action: RoomAction }): Promise<Room | null> {
  return parseRoomEnvelope(await apiRequest({ method: 'POST', path: `/api/rooms/${input.roomId}/transitions`, body: { action: input.action } }));
}

export async function autoAllocate(): Promise<void> {
  await apiRequest({ method: 'POST', path: '/api/allocations' });
}
