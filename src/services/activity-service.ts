import { isActivityType, type ActivityType } from '@/features/applications/activity-types';
import type { LogActivityInput } from '@/features/applications/activity-validation';
import { isUuid } from '@/lib/utils/form-data';
import type { ServiceResult } from './application-service';
import type { Viewer } from './current-user';
import { logServiceFailure } from './service-log';

export const ACTIVITIES_PAGE_SIZE = 20;

export type Activity = {
  id: string;
  type: ActivityType;
  description: string | null;
  occurredAt: string;
};

export type ActivityPage = { rows: Activity[]; total: number; page: number; pageCount: number };

const logFailure = (operation: string, error: unknown) => logServiceFailure('activity-service', operation, error);

/** Newest first by occurred_at. */
export async function listActivities(viewer: Viewer, applicationId: string, page: number): Promise<ServiceResult<ActivityPage>> {
  if (!isUuid(applicationId)) return { ok: false, error: 'not-found' };
  try {
    const from = (page - 1) * ACTIVITIES_PAGE_SIZE;
    const { data, error, count } = await viewer.supabase
      .from('application_activities')
      .select('id, activity_type, description, occurred_at', { count: 'exact' })
      .eq('user_id', viewer.userId)
      .eq('application_id', applicationId)
      .order('occurred_at', { ascending: false })
      .order('created_at', { ascending: false })
      .range(from, from + ACTIVITIES_PAGE_SIZE - 1);
    if (error?.code === 'PGRST103') return { ok: true, data: { rows: [], total: count ?? 0, page, pageCount: 0 } };
    if (error || !data || count === null) {
      logFailure('listActivities', error);
      return { ok: false, error: 'failed' };
    }
    const rows: Activity[] = [];
    for (const row of data) {
      if (!isActivityType(row.activity_type)) return { ok: false, error: 'failed' };
      rows.push({ id: row.id, type: row.activity_type, description: row.description, occurredAt: row.occurred_at });
    }
    return { ok: true, data: { rows, total: count, page, pageCount: Math.ceil(count / ACTIVITIES_PAGE_SIZE) } };
  } catch (error) {
    logFailure('listActivities', error);
    return { ok: false, error: 'failed' };
  }
}

/** Logs a user-recorded activity after confirming the parent application belongs to the viewer. */
export async function logActivity(viewer: Viewer, applicationId: string, input: LogActivityInput): Promise<ServiceResult<{ id: string }>> {
  if (!isUuid(applicationId)) return { ok: false, error: 'not-found' };
  try {
    const parent = await viewer.supabase
      .from('applications')
      .select('id')
      .eq('user_id', viewer.userId)
      .eq('id', applicationId)
      .maybeSingle();
    if (parent.error) {
      logFailure('logActivity.parent', parent.error);
      return { ok: false, error: 'failed' };
    }
    if (!parent.data) return { ok: false, error: 'not-found' };

    const { data, error } = await viewer.supabase
      .from('application_activities')
      .insert({
        application_id: applicationId,
        user_id: viewer.userId,
        activity_type: input.type,
        description: input.description,
        occurred_at: input.occurredAt,
      })
      .select('id')
      .single();
    if (error || !data) {
      logFailure('logActivity', error);
      return { ok: false, error: 'failed' };
    }
    return { ok: true, data: { id: data.id } };
  } catch (error) {
    logFailure('logActivity', error);
    return { ok: false, error: 'failed' };
  }
}
