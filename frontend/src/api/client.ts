import { errorMessageOf } from './parse';

// The one shared API client. 401 handling lives here, not in components.
let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}

export class ApiError extends Error {
  readonly status: number;
  constructor(input: { message: string; status: number }) {
    super(input.message);
    this.name = 'ApiError';
    this.status = input.status;
  }
}

export async function apiRequest(input: { method: 'GET' | 'POST'; path: string; body?: unknown; skipUnauthorizedHandler?: boolean }): Promise<unknown> {
  const init: RequestInit = { method: input.method, credentials: 'same-origin' };
  if (input.body !== undefined) {
    init.headers = { 'content-type': 'application/json' };
    init.body = JSON.stringify(input.body);
  }
  const response = await fetch(input.path, init);
  if (response.status === 204) return undefined;
  const json: unknown = await response.json().catch(() => undefined);
  if (response.status === 401 && input.skipUnauthorizedHandler !== true) onUnauthorized();
  if (!response.ok) throw new ApiError({ message: errorMessageOf(json), status: response.status });
  return json;
}
