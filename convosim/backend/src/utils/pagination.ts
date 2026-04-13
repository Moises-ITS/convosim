import { PaginatedResult } from '../types';

export function encodeCursor(timestamp: Date): string {
  return Buffer.from(timestamp.toISOString()).toString('base64url');
}

export function decodeCursor(cursor: string): Date {
  const iso = Buffer.from(cursor, 'base64url').toString('utf-8');
  const date = new Date(iso);
  if (isNaN(date.getTime())) {
    throw new Error('Invalid cursor');
  }
  return date;
}

export function buildPage<T extends { started_at?: Date; generated_at?: Date }>(
  rows: T[],
  limit: number,
  timestampField: keyof T = 'started_at' as keyof T
): PaginatedResult<T> {
  const hasMore = rows.length > limit;
  const data = hasMore ? rows.slice(0, limit) : rows;
  const lastRow = data[data.length - 1];
  const nextCursor =
    hasMore && lastRow
      ? encodeCursor(lastRow[timestampField] as unknown as Date)
      : null;
  return { data, nextCursor, hasMore };
}
