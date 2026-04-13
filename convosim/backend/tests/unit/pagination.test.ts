import { encodeCursor, decodeCursor, buildPage } from '../../src/utils/pagination';

describe('encodeCursor / decodeCursor', () => {
  it('round-trips a Date through encode → decode', () => {
    const date = new Date('2025-06-15T12:00:00.000Z');
    const encoded = encodeCursor(date);
    const decoded = decodeCursor(encoded);
    expect(decoded.toISOString()).toBe(date.toISOString());
  });

  it('produces a URL-safe base64 string (no + or /)', () => {
    const encoded = encodeCursor(new Date());
    expect(encoded).not.toMatch(/[+/=]/);
  });

  it('throws on invalid cursor', () => {
    expect(() => decodeCursor('notvalidbase64url!!!')).toThrow();
  });

  it('throws on a cursor that decodes to a non-date', () => {
    const bad = Buffer.from('not-a-date').toString('base64url');
    expect(() => decodeCursor(bad)).toThrow('Invalid cursor');
  });
});

describe('buildPage', () => {
  const makeRow = (started_at: Date) => ({ started_at, id: '1' });

  it('returns hasMore=false when rows <= limit', () => {
    const rows = [makeRow(new Date('2025-01-01'))];
    const result = buildPage(rows, 10);
    expect(result.hasMore).toBe(false);
    expect(result.nextCursor).toBeNull();
    expect(result.data).toHaveLength(1);
  });

  it('returns hasMore=true and nextCursor when rows > limit', () => {
    const rows = Array.from({ length: 6 }, (_, i) =>
      makeRow(new Date(`2025-01-0${i + 1}`))
    );
    const result = buildPage(rows, 5);
    expect(result.hasMore).toBe(true);
    expect(result.nextCursor).not.toBeNull();
    expect(result.data).toHaveLength(5);
  });

  it('returns empty page gracefully', () => {
    const result = buildPage([], 20);
    expect(result.hasMore).toBe(false);
    expect(result.nextCursor).toBeNull();
    expect(result.data).toHaveLength(0);
  });

  it('nextCursor encodes the last row timestamp', () => {
    const dates = [
      new Date('2025-03-01'),
      new Date('2025-02-01'),
      new Date('2025-01-01'),
    ];
    const rows = [...dates.map(makeRow), makeRow(new Date('2024-12-01'))];
    const result = buildPage(rows, 3);
    const decoded = decodeCursor(result.nextCursor!);
    expect(decoded.toISOString()).toBe(dates[2].toISOString());
  });
});
