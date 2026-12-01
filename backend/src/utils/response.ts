import type { Response } from 'express';

export type Page<T> = { items: readonly T[]; page: number; pageSize: number; total: number };

export function sendSuccess<T>(input: { res: Response; status: 200 | 201; data: T }): void {
  input.res.status(input.status).json({ success: true, data: input.data });
}

export function sendNoContent(input: { res: Response }): void {
  input.res.status(204).end();
}

export function sendError(input: { res: Response; status: number; message: string }): void {
  input.res.status(input.status).json({ success: false, error: { message: input.message } });
}
