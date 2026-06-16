import { BadRequestException } from '@nestjs/common';

export function toMajor(amountMinor: number | null): number | null {
  return amountMinor === null ? null : amountMinor / 100;
}

export function parseMinorAmount(
  body: Record<string, unknown>,
  fieldPrefix = 'value',
): number {
  const minorField = `${fieldPrefix}Minor`;

  if (typeof body[minorField] === 'number' && Number.isInteger(body[minorField])) {
    return body[minorField];
  }

  if (typeof body[fieldPrefix] === 'number' && Number.isFinite(body[fieldPrefix])) {
    return Math.round(body[fieldPrefix] * 100);
  }

  throw new BadRequestException(
    `${minorField} must be an integer, or ${fieldPrefix} must be a number.`,
  );
}

export function optionalString(
  value: unknown,
  fieldName: string,
): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    throw new BadRequestException(`${fieldName} must be a string or null.`);
  }

  return value.trim() || null;
}

export function requiredString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new BadRequestException(`${fieldName} must be a non-empty string.`);
  }

  return value.trim();
}

export function optionalBoolean(
  value: unknown,
  fieldName: string,
): boolean | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== 'boolean') {
    throw new BadRequestException(`${fieldName} must be a boolean.`);
  }

  return value;
}

export function optionalInteger(
  value: unknown,
  fieldName: string,
): number | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new BadRequestException(`${fieldName} must be an integer or null.`);
  }

  return value;
}
