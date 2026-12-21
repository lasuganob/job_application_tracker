import { isApplicationStatus, type ApplicationStatus } from '@/features/applications/application-status';
import { followUpIndicator, staleEligibleStatuses, staleIndicator } from '@/features/applications/reminders';
import type { ServiceResult } from './application-service';
import type { Viewer } from './current-user';
import { logServiceFailure } from './service-log';

const logFailure = (operation: string, error: unknown) => logServiceFailure('reminder-service', operation, error);

const DAY_MS = 24 * 60 * 60 * 1000;
/** Upper bound on candidates per query; reported to the UI when reached. */
export const REMINDER_CANDIDATE_LIMIT = 500;

export type ReminderItem = {
  id: string;
  companyName: string;
  roleTitle: string;
  status: ApplicationStatus;
  since: string;
  daysSince: number;
  daysOverdue: number;
};

export type Reminders = { items: ReminderItem[]; truncated: boolean };

/**
 * Applied applications whose follow-up is due: 7+ local calendar days since applied_at and no
 * employer_response on that attempt. A local-date difference of 7 days needs more than 6 elapsed
 * days, so the query pre-filters on that and the shared rule decides the exact boundary.
 */
export async function loadFollowUpsDue(viewer: Viewer, timeZone: string, now: Date): Promise<ServiceResult<Reminders>> {
  try {
    const { data, error } = await viewer.supabase
      .from('applications')
      .select('id, company_name, role_title, status, applied_at, responses:application_activities!application_activities_application_owner_fkey(id)')
      .eq('user_id', viewer.userId)
      .eq('status', 'applied')
      .not('applied_at', 'is', null)
      .lte('applied_at', new Date(now.getTime() - 6 * DAY_MS).toISOString())
      .eq('responses.activity_type', 'employer_response')
      .limit(1, { referencedTable: 'responses' })
      .order('applied_at', { ascending: true })
      .limit(REMINDER_CANDIDATE_LIMIT);
    if (error || !data) {
      logFailure('loadFollowUpsDue', error);
      return { ok: false, error: 'failed' };
    }

    const items: ReminderItem[] = [];
    for (const row of data) {
      if (!isApplicationStatus(row.status) || !row.applied_at) continue;
      const indicator = followUpIndicator({ status: row.status, appliedAt: row.applied_at }, row.responses.length > 0, timeZone, now);
      if (indicator.due) {
        items.push({ id: row.id, companyName: row.company_name, roleTitle: row.role_title, status: row.status, since: row.applied_at, daysSince: indicator.daysSince, daysOverdue: indicator.daysOverdue });
      }
    }
    items.sort((a, b) => b.daysOverdue - a.daysOverdue);
    return { ok: true, data: { items, truncated: data.length === REMINDER_CANDIDATE_LIMIT } };
  } catch (error) {
    logFailure('loadFollowUpsDue', error);
    return { ok: false, error: 'failed' };
  }
}

/** Applied or interview applications with no recorded activity for 21+ local calendar days. */
export async function loadStaleApplications(viewer: Viewer, timeZone: string, now: Date): Promise<ServiceResult<Reminders>> {
  try {
    const { data, error } = await viewer.supabase
      .from('applications')
      .select('id, company_name, role_title, status, last_activity_at')
      .eq('user_id', viewer.userId)
      .in('status', [...staleEligibleStatuses])
      .lte('last_activity_at', new Date(now.getTime() - 20 * DAY_MS).toISOString())
      .order('last_activity_at', { ascending: true })
      .limit(REMINDER_CANDIDATE_LIMIT);
    if (error || !data) {
      logFailure('loadStaleApplications', error);
      return { ok: false, error: 'failed' };
    }

    const items: ReminderItem[] = [];
    for (const row of data) {
      if (!isApplicationStatus(row.status)) continue;
      const indicator = staleIndicator({ status: row.status, lastActivityAt: row.last_activity_at }, timeZone, now);
      if (indicator.due) {
        items.push({ id: row.id, companyName: row.company_name, roleTitle: row.role_title, status: row.status, since: row.last_activity_at, daysSince: indicator.daysSince, daysOverdue: indicator.daysOverdue });
      }
    }
    return { ok: true, data: { items, truncated: data.length === REMINDER_CANDIDATE_LIMIT } };
  } catch (error) {
    logFailure('loadStaleApplications', error);
    return { ok: false, error: 'failed' };
  }
}
