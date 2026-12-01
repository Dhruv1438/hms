export const SESSION_COOKIE = 'hms_session';
const MAX_AGE_SECONDS = 12 * 60 * 60;

export function readCookie(input: { header: string | undefined; name: string }): string | null {
  if (input.header === undefined) return null;
  for (const part of input.header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() === input.name) return part.slice(index + 1).trim();
  }
  return null;
}

export function sessionCookie(input: { token: string; secure: boolean }): string {
  return `${SESSION_COOKIE}=${input.token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${MAX_AGE_SECONDS}${input.secure ? '; Secure' : ''}`;
}

export function clearedSessionCookie(input: { secure: boolean }): string {
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${input.secure ? '; Secure' : ''}`;
}
