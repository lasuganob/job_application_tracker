import type { SupabaseClient } from '@supabase/supabase-js';
import { applicationStatuses, type ApplicationStatus } from '@/features/applications/application-status';

export type RecentApplication = {
  id: string;
  companyName: string;
  roleTitle: string;
  status: ApplicationStatus;
  createdAt: string;
};

export type DashboardData = {
  counts: Record<ApplicationStatus, number>;
  recentApplications: RecentApplication[];
  timezone: string;
};

export type DashboardResult =
  | { data: DashboardData; error: null }
  | { data: null; error: 'load-failed' };

function isApplicationStatus(value: unknown): value is ApplicationStatus {
  return typeof value === 'string' && applicationStatuses.some((status) => status === value);
}

function isRecentApplication(value: unknown): value is {
  id: string;
  company_name: string;
  role_title: string;
  status: ApplicationStatus;
  created_at: string;
} {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === 'string'
    && typeof row.company_name === 'string'
    && typeof row.role_title === 'string'
    && typeof row.created_at === 'string'
    && isApplicationStatus(row.status);
}

export async function loadDashboardData(client: SupabaseClient, userId: string): Promise<DashboardResult> {
  try {
    const countEntries = await Promise.all(applicationStatuses.map(async (status) => {
      const { count, error } = await client
        .from('applications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', status);
      return { status, count, error };
    }));

    const [recentResult, profileResult] = await Promise.all([
      client
        .from('applications')
        .select('id, company_name, role_title, status, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(5),
      client
        .from('profiles')
        .select('timezone')
        .eq('id', userId)
        .maybeSingle(),
    ]);

    if (
      countEntries.some(({ error }) => error !== null)
      || recentResult.error
      || profileResult.error
      || !Array.isArray(recentResult.data)
      || !recentResult.data.every(isRecentApplication)
      || (profileResult.data !== null && typeof profileResult.data.timezone !== 'string')
    ) {
      return { data: null, error: 'load-failed' };
    }

    const counts = Object.fromEntries(
      countEntries.map(({ status, count }) => [status, count ?? 0]),
    ) as Record<ApplicationStatus, number>;

    return {
      error: null,
      data: {
        counts,
        timezone: profileResult.data?.timezone ?? 'Asia/Manila',
        recentApplications: recentResult.data.map((row) => ({
          id: row.id,
          companyName: row.company_name,
          roleTitle: row.role_title,
          status: row.status,
          createdAt: row.created_at,
        })),
      },
    };
  } catch {
    return { data: null, error: 'load-failed' };
  }
}
