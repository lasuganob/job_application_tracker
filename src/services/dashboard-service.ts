import { activeStatuses, applicationStatuses, isApplicationStatus, mapStatuses, type ApplicationStatus } from '@/features/applications/application-status';
import type { ServerSupabaseClient } from './current-user';

export type RecentApplication = {
  id: string;
  companyName: string;
  roleTitle: string;
  status: ApplicationStatus;
  createdAt: string;
};

export type StatusCounts = { counts: Record<ApplicationStatus, number>; active: number; total: number };

export type LoadResult<T> = { ok: true; data: T } | { ok: false; error: 'load-failed' };

/**
 * Per-status counts. Nine parallel HEAD requests with `count: 'exact'` return only numbers, stay
 * correct for any number of rows, and use the (user_id, status) index. Fetching every row's status to
 * count in Node would transfer data proportional to the user's history.
 */
export async function loadStatusCounts(client: ServerSupabaseClient, userId: string): Promise<LoadResult<StatusCounts>> {
  try {
    const results = await Promise.all(applicationStatuses.map(async (status) => {
      const { count, error } = await client
        .from('applications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', status);
      return { status, count, error };
    }));
    if (results.some(({ error, count }) => error !== null || count === null)) return { ok: false, error: 'load-failed' };

    const counts = mapStatuses((status) => results.find((result) => result.status === status)?.count ?? 0);
    const active = activeStatuses.reduce((sum, status) => sum + counts[status], 0);
    const total = applicationStatuses.reduce((sum, status) => sum + counts[status], 0);
    return { ok: true, data: { counts, active, total } };
  } catch {
    return { ok: false, error: 'load-failed' };
  }
}

export async function loadRecentApplications(client: ServerSupabaseClient, userId: string): Promise<LoadResult<RecentApplication[]>> {
  try {
    const { data, error } = await client
      .from('applications')
      .select('id, company_name, role_title, status, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5);
    if (error || !data) return { ok: false, error: 'load-failed' };

    const rows: RecentApplication[] = [];
    for (const row of data) {
      if (!isApplicationStatus(row.status)) return { ok: false, error: 'load-failed' };
      rows.push({ id: row.id, companyName: row.company_name, roleTitle: row.role_title, status: row.status, createdAt: row.created_at });
    }
    return { ok: true, data: rows };
  } catch {
    return { ok: false, error: 'load-failed' };
  }
}
