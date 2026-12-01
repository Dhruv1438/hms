import type { RowDataPacket } from 'mysql2/promise';

// Narrowing helpers: DB rows are untrusted until each column is checked.
function raw(input: { row: RowDataPacket; key: string }): unknown {
  const value: unknown = input.row[input.key];
  return value;
}

export function colString(input: { row: RowDataPacket; key: string }): string {
  const value = raw(input);
  if (typeof value !== 'string') throw new Error(`Column ${input.key} is not a string`);
  return value;
}

export function colStringOrNull(input: { row: RowDataPacket; key: string }): string | null {
  const value = raw(input);
  if (value === null) return null;
  return colString(input);
}

export function colNumber(input: { row: RowDataPacket; key: string }): number {
  const value = raw(input);
  if (typeof value !== 'number') throw new Error(`Column ${input.key} is not a number`);
  return value;
}

export function colBool(input: { row: RowDataPacket; key: string }): boolean {
  const value = raw(input);
  if (typeof value === 'boolean') return value;
  if (value === 0 || value === 1) return value === 1;
  throw new Error(`Column ${input.key} is not a boolean`);
}

export function colDateOrNull(input: { row: RowDataPacket; key: string }): Date | null {
  const value = raw(input);
  if (value === null) return null;
  if (value instanceof Date) return value;
  throw new Error(`Column ${input.key} is not a date`);
}
