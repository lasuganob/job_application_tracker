import { describe, expect, it } from 'vitest';
import { calendarDaysBetween, instantToWallTime, isValidTimeZone, wallTimeToInstant } from './dates';

describe('wallTimeToInstant', () => {
  it('reads wall time in a fixed-offset zone', () => {
    expect(wallTimeToInstant('2026-12-21T09:30', 'Asia/Manila')?.toISOString()).toBe('2026-12-21T01:30:00.000Z');
  });

  it('handles DST zones on both sides of a change', () => {
    expect(wallTimeToInstant('2026-01-15T12:00', 'America/New_York')?.toISOString()).toBe('2026-01-15T17:00:00.000Z');
    expect(wallTimeToInstant('2026-07-15T12:00', 'America/New_York')?.toISOString()).toBe('2026-07-15T16:00:00.000Z');
  });

  it('round-trips with instantToWallTime', () => {
    const instant = wallTimeToInstant('2026-03-05T23:45', 'Europe/Berlin');
    expect(instant && instantToWallTime(instant, 'Europe/Berlin')).toBe('2026-03-05T23:45');
  });

  it.each(['', '2026-02-30T10:00', '2026-12-21 10:00', '2026-12-21T24:00', 'nonsense'])('rejects %j', (value) => {
    expect(wallTimeToInstant(value, 'UTC')).toBeNull();
  });
});

describe('calendarDaysBetween', () => {
  it('counts local calendar dates, not 24-hour periods', () => {
    // 23:59 to 00:01 the next local day is one calendar day.
    expect(calendarDaysBetween(new Date('2026-12-01T15:59:00Z'), new Date('2026-12-01T16:01:00Z'), 'Asia/Manila')).toBe(1);
    expect(calendarDaysBetween(new Date('2026-12-01T15:59:00Z'), new Date('2026-12-01T16:01:00Z'), 'UTC')).toBe(0);
  });
});

describe('isValidTimeZone', () => {
  it.each(['Asia/Manila', 'America/New_York', 'UTC'])('accepts %s', (tz) => expect(isValidTimeZone(tz)).toBe(true));
  it.each(['', 'Mars/Olympus', 'asia/manila ', 42, null])('rejects %j', (tz) => expect(isValidTimeZone(tz)).toBe(false));
});
