import jwt from 'jsonwebtoken';
import type { User } from '../domain/types.js';

const ALGORITHM = 'HS256';
const EXPIRES_IN_SECONDS = 12 * 60 * 60;

export type TokenService = {
  sign(input: { user: User }): string;
  verify(input: { token: string }): { userId: string } | null;
};

export function createTokenService(input: { secret: string }): TokenService {
  return {
    sign({ user }) {
      // Payload carries IDs and roles only.
      return jwt.sign({ role: user.role }, input.secret, { algorithm: ALGORITHM, subject: user.id, expiresIn: EXPIRES_IN_SECONDS });
    },
    verify({ token }) {
      try {
        const payload = jwt.verify(token, input.secret, { algorithms: [ALGORITHM] });
        if (typeof payload === 'object' && typeof payload.sub === 'string') return { userId: payload.sub };
        return null;
      } catch {
        return null;
      }
    },
  };
}
