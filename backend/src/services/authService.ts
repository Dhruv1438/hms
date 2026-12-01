import bcrypt from 'bcryptjs';
import { AppError } from '../errors/AppError.js';
import type { UserRepository } from '../repositories/types.js';
import type { TokenService } from './tokenService.js';
import type { Role } from '../domain/types.js';

export type LoginResult = { token: string; user: { id: string; username: string; fullName: string; role: Role } };

export function createAuthService(deps: { users: UserRepository; tokens: TokenService }) {
  // Same error and similar work whether or not the account exists.
  const dummyHash = bcrypt.hashSync('not-a-real-password', 10);
  return {
    async login(input: { username: string; password: string }): Promise<LoginResult> {
      const user = await deps.users.findByUsername({ username: input.username });
      const valid = await bcrypt.compare(input.password, user?.passwordHash ?? dummyHash);
      if (user === null || !valid) throw new AppError({ message: 'Invalid credentials', statusCode: 401 });
      return { token: deps.tokens.sign({ user }), user: { id: user.id, username: user.username, fullName: user.fullName, role: user.role } };
    },
  };
}
export type AuthService = ReturnType<typeof createAuthService>;
