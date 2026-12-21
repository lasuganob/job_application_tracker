import { calendarDaysBetween } from '@/lib/utils/dates';
import type { ApplicationStatus } from './application-status';

// Indicators only: nothing here changes an application's status (business_logic.md sections 2-3).

export const FOLLOW_UP_AFTER_DAYS = 7;
export const STALE_AFTER_DAYS = 21;

export type ReminderIndicator = { due: false } | { due: true; daysSince: number; daysOverdue: number };

/** Due when the local date is on or after the local date of applied_at + 7, with no employer response. */
export function followUpIndicator(
  application: { status: ApplicationStatus; appliedAt: string | null },
  hasEmployerResponse: boolean,
  timeZone: string,
  now: Date,
): ReminderIndicator {
  if (application.status !== 'applied' || application.appliedAt === null || hasEmployerResponse) {
    return { due: false };
  }
  const daysSince = calendarDaysBetween(new Date(application.appliedAt), now, timeZone);
  return daysSince >= FOLLOW_UP_AFTER_DAYS
    ? { due: true, daysSince, daysOverdue: daysSince - FOLLOW_UP_AFTER_DAYS }
    : { due: false };
}

export const staleEligibleStatuses = ['applied', 'interview'] as const satisfies readonly ApplicationStatus[];

/** Stale when the local date is on or after the local date of last_activity_at + 21. */
export function staleIndicator(
  application: { status: ApplicationStatus; lastActivityAt: string },
  timeZone: string,
  now: Date,
): ReminderIndicator {
  if (!staleEligibleStatuses.some((status) => status === application.status)) return { due: false };
  const daysSince = calendarDaysBetween(new Date(application.lastActivityAt), now, timeZone);
  return daysSince >= STALE_AFTER_DAYS
    ? { due: true, daysSince, daysOverdue: daysSince - STALE_AFTER_DAYS }
    : { due: false };
}
