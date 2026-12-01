import process from 'node:process';

export type Env = {
  readonly nodeEnv: string;
  readonly port: number;
  readonly jwtSecret: string;
  readonly databaseUrl: string;
};

export function requireVar(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function loadEnv(): Env {
  const nodeEnv = process.env['NODE_ENV'] ?? 'development';
  const port = Number.parseInt(requireVar('PORT'), 10);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error('Environment variable PORT must be an integer between 0 and 65535');
  }
  const jwtSecret = requireVar('JWT_SECRET');
  if (jwtSecret.length < 32) {
    throw new Error('Environment variable JWT_SECRET must be at least 32 characters');
  }
  const databaseUrl = requireVar('DATABASE_URL');
  if (!databaseUrl.startsWith('mysql://')) {
    throw new Error('Environment variable DATABASE_URL must be a mysql:// connection link');
  }
  return { nodeEnv, port, jwtSecret, databaseUrl };
}
