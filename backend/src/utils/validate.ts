import { AppError } from '../errors/AppError.js';
import { findOption } from '../domain/types.js';

export type FieldRule =
  | { type: 'string'; min: number; max: number; pattern?: RegExp }
  | { type: 'uuid' }
  | { type: 'integer'; min: number; max: number }
  | { type: 'boolean' }
  | { type: 'enum'; values: readonly string[] };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fail(input: { name: string; reason: string }): never {
  throw new AppError({ message: `Invalid field "${input.name}": ${input.reason}`, statusCode: 422 });
}

// Cheapest checks first: exists -> type -> size -> characters -> format. No DB checks here.
export function validateField(input: { name: string; value: unknown; rule: FieldRule }): string | number | boolean {
  const { name, value, rule } = input;
  if (value === undefined || value === null || value === '') fail({ name, reason: 'is required' });
  switch (rule.type) {
    case 'string': {
      if (typeof value !== 'string') return fail({ name, reason: 'must be a string' });
      if (value.length < rule.min || value.length > rule.max) return fail({ name, reason: `length must be ${rule.min}-${rule.max}` });
      if (rule.pattern !== undefined && !rule.pattern.test(value)) return fail({ name, reason: 'has an invalid format' });
      return value;
    }
    case 'uuid': {
      if (typeof value !== 'string') return fail({ name, reason: 'must be a string' });
      if (value.length !== 36) return fail({ name, reason: 'must be a UUID' });
      if (!uuidPattern.test(value)) return fail({ name, reason: 'must be a UUID' });
      return value;
    }
    case 'integer': {
      if (typeof value !== 'number' || !Number.isInteger(value)) return fail({ name, reason: 'must be an integer' });
      if (value < rule.min || value > rule.max) return fail({ name, reason: `must be between ${rule.min} and ${rule.max}` });
      return value;
    }
    case 'boolean': {
      if (typeof value !== 'boolean') return fail({ name, reason: 'must be a boolean' });
      return value;
    }
    case 'enum': {
      const match = findOption({ values: rule.values, value });
      if (match === undefined) return fail({ name, reason: `must be one of: ${rule.values.join(', ')}` });
      return match;
    }
  }
}

// Reads a string field and returns it typed.
export function readString(input: { source: unknown; name: string; rule: Extract<FieldRule, { type: 'string' | 'uuid' }> }): string {
  const value = readField({ source: input.source, name: input.name });
  const result = validateField({ name: input.name, value, rule: input.rule });
  if (typeof result !== 'string') return fail({ name: input.name, reason: 'must be a string' });
  return result;
}

export function readEnum<T extends string>(input: { source: unknown; name: string; values: readonly T[] }): T {
  const value = readField({ source: input.source, name: input.name });
  validateField({ name: input.name, value, rule: { type: 'enum', values: input.values } });
  const match = findOption({ values: input.values, value });
  if (match === undefined) return fail({ name: input.name, reason: 'is invalid' });
  return match;
}

function readField(input: { source: unknown; name: string }): unknown {
  if (typeof input.source !== 'object' || input.source === null) {
    throw new AppError({ message: 'Request body must be a JSON object', statusCode: 400 });
  }
  return Object.entries(input.source).find(([key]) => key === input.name)?.[1];
}
