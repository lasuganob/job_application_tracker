import { describe, expect, it } from 'vitest';
import { applicationStatuses } from './application-status';
import { followUpIndicator, staleIndicator } from './reminders';

const tz = 'Asia/Manila'; // UTC+8, no DST

// 2026-12-01 10:00 local time in Manila.
const appliedAt = '2026-12-01T02:00:00Z';
const localNoon = (day: number) => new Date(Date.UTC(2026, 11, day, 4, 0)); // 12:00 Manila on Dec `day`

describe('followUpIndicator', () => {
  it('is not due on day 6', () => {
    expect(followUpIndicator({ status: 'applied', appliedAt }, false, tz, localNoon(7))).toEqual({ due: false });
  });

  it('is due on day 7', () => {
    expect(followUpIndicator({ status: 'applied', appliedAt }, false, tz, localNoon(8)))
      .toEqual({ due: true, daysSince: 7, daysOverdue: 0 });
  });

  it('is due on day 8 and one day overdue', () => {
    expect(followUpIndicator({ status: 'applied', appliedAt }, false, tz, localNoon(9)))
      .toEqual({ due: true, daysSince: 8, daysOverdue: 1 });
  });

  it('uses the profile timezone around local midnight', () => {
    // Applied 2026-12-01 23:30 Manila (15:30Z). Day 7 starts at 2026-12-08 00:00 Manila (2026-12-07 16:00Z).
    const lateApplied = '2026-12-01T15:30:00Z';
    expect(followUpIndicator({ status: 'applied', appliedAt: lateApplied }, false, tz, new Date('2026-12-07T15:59:00Z')).due).toBe(false);
    expect(followUpIndicator({ status: 'applied', appliedAt: lateApplied }, false, tz, new Date('2026-12-07T16:00:00Z')).due).toBe(true);
    // In UTC the same instants fall on different calendar dates.
    expect(followUpIndicator({ status: 'applied', appliedAt: lateApplied }, false, 'UTC', new Date('2026-12-07T16:00:00Z')).due).toBe(false);
  });

  it('is suppressed by an employer response', () => {
    expect(followUpIndicator({ status: 'applied', appliedAt }, true, tz, localNoon(20))).toEqual({ due: false });
  });

  it('is not due without applied_at', () => {
    expect(followUpIndicator({ status: 'applied', appliedAt: null }, false, tz, localNoon(20))).toEqual({ due: false });
  });

  it('applies only to the applied status', () => {
    for (const status of applicationStatuses.filter((s) => s !== 'applied')) {
      expect(followUpIndicator({ status, appliedAt }, false, tz, localNoon(20)).due).toBe(false);
    }
  });
});

describe('staleIndicator', () => {
  const lastActivityAt = appliedAt;
  const may = (day: number) => localNoon(day); // December days; Dec 1 + 21 = Dec 22

  it('is not stale on day 20', () => {
    expect(staleIndicator({ status: 'applied', lastActivityAt }, tz, may(21)).due).toBe(false);
  });

  it('is stale on day 21', () => {
    expect(staleIndicator({ status: 'applied', lastActivityAt }, tz, may(22))).toEqual({ due: true, daysSince: 21, daysOverdue: 0 });
  });

  it('is stale on day 22', () => {
    expect(staleIndicator({ status: 'interview', lastActivityAt }, tz, may(23))).toEqual({ due: true, daysSince: 22, daysOverdue: 1 });
  });

  it('applies only to applied and interview', () => {
    for (const status of applicationStatuses) {
      expect(staleIndicator({ status, lastActivityAt }, tz, may(30)).due).toBe(status === 'applied' || status === 'interview');
    }
  });
});
