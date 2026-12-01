import type { Request, RequestHandler } from 'express';
import { AppError } from '../errors/AppError.js';
import type { Role, User } from '../domain/types.js';
import type { UserRepository } from '../repositories/types.js';
import type { TokenService } from '../services/tokenService.js';
import { readCookie, SESSION_COOKIE } from './cookies.js';

const authenticated = new WeakMap<Request, User>();

export function getActor(input: { req: Request }): User {
  const user = authenticated.get(input.req);
  if (user === undefined) throw new AppError({ message: 'Authentication required', statusCode: 401 });
  return user;
}

export function createAuthenticate(deps: { tokens: TokenService; users: UserRepository }): RequestHandler {
  return async (req, _res, next) => {
    const token = readCookie({ header: req.headers.cookie, name: SESSION_COOKIE });
    const verified = token === null ? null : deps.tokens.verify({ token });
    const user = verified === null ? null : await deps.users.findById({ id: verified.userId });
    if (user === null) throw new AppError({ message: 'Authentication required', statusCode: 401 });
    authenticated.set(req, user);
    next();
  };
}

export function requireRole(input: { roles: readonly Role[] }): RequestHandler {
  return (req, _res, next) => {
    const actor = getActor({ req });
    if (!input.roles.includes(actor.role)) throw new AppError({ message: 'You are not allowed to perform this action', statusCode: 403 });
    next();
  };
}
