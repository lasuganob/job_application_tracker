import { compareTags, type Tag } from '@/features/tags/validation';
import {
  isApplicationPriority,
  isApplicationSource,
  type ApplicationPriority,
  type ApplicationSource,
} from '@/features/applications/application-details';
import { activeStatuses, isApplicationStatus, type ApplicationStatus } from '@/features/applications/application-status';
import { duplicateWindowStart, isPotentialDuplicate } from '@/features/applications/duplicates';
import {
  APPLICATIONS_PAGE_SIZE,
  escapeLikePattern,
  quotePostgrestValue,
  type ListParams,
} from '@/features/applications/list-params';
import { canReapply, checkStatusChange } from '@/features/applications/transitions';
import type { ApplicationDetailsInput, CreateApplicationInput } from '@/features/applications/validation';
import { isUuid } from '@/lib/utils/form-data';
import type { Viewer } from './current-user';
import { logServiceFailure } from './service-log';

// Every query filters by the viewer's user_id in addition to RLS, and every write goes through
// either a user-scoped update or a security-invoker database function.

export type ApplicationSummary = {
  id: string;
  companyName: string;
  roleTitle: string;
  status: ApplicationStatus;
  priority: ApplicationPriority | null;
  appliedAt: string | null;
  lastActivityAt: string;
  createdAt: string;
};

/** The resume an application used. A deleted resume keeps its file name (D6). */
export type ApplicationResume = { id: string; fileName: string; contentType: string; deleted: boolean };

export type ApplicationDetail = ApplicationSummary & {
  source: ApplicationSource | null;
  jobUrl: string | null;
  notes: string | null;
  resume: ApplicationResume | null;
  tags: Tag[];
  companyId: string;
  companyLogoPath: string | null;
  previousAttempt: AttemptLink | null;
  nextAttempt: AttemptLink | null;
};

export type AttemptLink = { id: string; status: ApplicationStatus; createdAt: string };

export type DuplicateMatch = { id: string; companyName: string; roleTitle: string; status: ApplicationStatus; createdAt: string };

export type ServiceFailure =
  | 'not-found'
  | 'invalid-transition'
  | 'applied-date-required'
  | 'already-reapplied'
  | 'invalid-tag'
  | 'invalid-resume'
  | 'failed';

export type ServiceResult<T> = { ok: true; data: T } | { ok: false; error: ServiceFailure };

export const summaryColumns = 'id, company_name, role_title, status, priority, applied_at, last_activity_at, created_at';

/** Detail pages also need the longer fields, the resume used, and the linked company. */
const listColumns = `${summaryColumns}, application_tags(tags(id,name,color,category)), company:companies!applications_company_same_user_fkey(logo_path)`;
const detailColumns = `${listColumns}, previous_application_id, source, job_url, notes, company_id,
  resume:resumes!applications_resume_same_user_fkey(id, file_name, content_type, deleted_at)`;

export type SummaryRow = {
  id: string;
  company_name: string;
  role_title: string;
  status: string;
  priority: string | null;
  applied_at: string | null;
  last_activity_at: string;
  created_at: string;
};

export function toSummary(row: SummaryRow): ApplicationSummary | null {
  if (!isApplicationStatus(row.status)) return null;
  return {
    id: row.id,
    companyName: row.company_name,
    roleTitle: row.role_title,
    status: row.status,
    // Unknown stored values show as not set instead of failing the whole page.
    priority: isApplicationPriority(row.priority) ? row.priority : null,
    appliedAt: row.applied_at,
    lastActivityAt: row.last_activity_at,
    createdAt: row.created_at,
  };
}

export function toSummaries(rows: SummaryRow[]): ApplicationSummary[] | null {
  const result: ApplicationSummary[] = [];
  for (const row of rows) {
    const summary = toSummary(row);
    if (!summary) return null;
    result.push(summary);
  }
  return result;
}

const logFailure = (operation: string, error: unknown) => logServiceFailure('application-service', operation, error);

/** Maps errors raised by the lifecycle database functions to service failures. */
function rpcFailure(operation: string, error: { code?: string; message?: string }): ServiceFailure {
  if (error.code === 'P0002') return 'not-found';
  if (error.code === 'PT409' || error.message?.includes('application_tags')) return 'invalid-tag';
  if (error.code === '23503') return 'invalid-resume';
  if (error.code === '23514') {
    if (error.message?.includes('deleted resumes')) return 'invalid-resume';
    if (error.message?.includes('linked to a company')) {
      logFailure(operation, error);
      return 'failed';
    }
    if (error.message?.includes('later attempt')) return 'already-reapplied';
    if (error.message?.includes('applied_at')) return 'applied-date-required';
    return 'invalid-transition';
  }
  logFailure(operation, error);
  return 'failed';
}

function saveApplication(viewer: Viewer, input: ApplicationDetailsInput, target: { p_id: string } | { p_status: string }) {
  return viewer.supabase.rpc('save_tagged_application', {
    ...target,
    p_company_name: input.companyName,
    p_role_title: input.roleTitle,
    p_source: input.source ?? undefined,
    p_job_url: input.jobUrl ?? undefined,
    p_priority: input.priority ?? undefined,
    p_notes: input.notes ?? undefined,
    p_resume_id: input.resumeId ?? undefined,
    p_tags: input.tagIds,
  });
}

export type ApplicationPage = { rows: (ApplicationSummary & { tags: Tag[]; companyLogoPath: string | null })[]; total: number; page: number; pageCount: number };

export async function listApplications(viewer: Viewer, params: ListParams): Promise<ServiceResult<ApplicationPage>> {
  try {
    const from = (params.page - 1) * APPLICATIONS_PAGE_SIZE;
    const table = viewer.supabase.from('applications');
    let query = (params.tags.length
      ? table.select(`${listColumns},matched:application_tags!inner(tag_id)`, { count: 'exact' })
      : table.select(listColumns, { count: 'exact' })
    ).eq('user_id', viewer.userId);

    // A separate inner embed filters parent rows without narrowing their displayed badges.
    if (params.tags.length) query = query.in('matched.tag_id', params.tags);
    if (params.q) {
      const pattern = quotePostgrestValue(`%${escapeLikePattern(params.q)}%`);
      query = query.or(`company_name.ilike.${pattern},role_title.ilike.${pattern}`);
    }
    if (params.statuses.length > 0) query = query.in('status', params.statuses);

    if (params.sort === 'company') {
      query = query.order('company_name', { ascending: true }).order('created_at', { ascending: false });
    } else if (params.sort === 'activity') {
      query = query.order('last_activity_at', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const { data, error, count } = await query.order('id').range(from, from + APPLICATIONS_PAGE_SIZE - 1);
    if (error || !data || count === null) {
      // PGRST103: requested range is past the end, e.g. a stale page number.
      if (error?.code === 'PGRST103') return { ok: true, data: { rows: [], total: count ?? 0, page: params.page, pageCount: 0 } };
      logFailure('listApplications', error);
      return { ok: false, error: 'failed' };
    }
    const rows = toSummaries(data);
    if (!rows) return { ok: false, error: 'failed' };
    return {
      ok: true,
      data: {
        rows: rows.map((row, index) => ({ ...row, tags: data[index].application_tags.map(link => link.tags).sort(compareTags), companyLogoPath: data[index].company?.logo_path ?? null })),
        total: count,
        page: params.page,
        pageCount: Math.ceil(count / APPLICATIONS_PAGE_SIZE),
      },
    };
  } catch (error) {
    logFailure('listApplications', error);
    return { ok: false, error: 'failed' };
  }
}

type LoadedApplication = Omit<ApplicationDetail, 'previousAttempt' | 'nextAttempt'> & { previousApplicationId: string | null };

async function loadSummary(viewer: Viewer, id: string): Promise<ServiceResult<LoadedApplication>> {
  if (!isUuid(id)) return { ok: false, error: 'not-found' };
  const { data, error } = await viewer.supabase
    .from('applications')
    .select(detailColumns)
    .eq('user_id', viewer.userId)
    .eq('id', id)
    .maybeSingle();
  if (error) {
    logFailure('loadSummary', error);
    return { ok: false, error: 'failed' };
  }
  if (!data) return { ok: false, error: 'not-found' };
  const summary = toSummary(data);
  if (!summary) return { ok: false, error: 'failed' };
  return {
    ok: true,
    data: {
      ...summary,
      tags: data.application_tags.map(link => link.tags).sort(compareTags),
      previousApplicationId: data.previous_application_id,
      source: isApplicationSource(data.source) ? data.source : null,
      jobUrl: data.job_url,
      notes: data.notes,
      resume: data.resume ? { id: data.resume.id, fileName: data.resume.file_name, contentType: data.resume.content_type, deleted: data.resume.deleted_at !== null } : null,
      companyId: data.company_id,
      companyLogoPath: data.company?.logo_path ?? null,
    },
  };
}

function toAttemptLink(row: { id: string; status: string; created_at: string } | null): AttemptLink | null {
  if (!row || !isApplicationStatus(row.status)) return null;
  return { id: row.id, status: row.status, createdAt: row.created_at };
}

export async function getApplication(viewer: Viewer, id: string): Promise<ServiceResult<ApplicationDetail>> {
  try {
    const base = await loadSummary(viewer, id);
    if (!base.ok) return base;
    const { previousApplicationId, ...summary } = base.data;

    const [previous, next] = await Promise.all([
      previousApplicationId
        ? viewer.supabase.from('applications').select('id, status, created_at')
          .eq('user_id', viewer.userId).eq('id', previousApplicationId).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      viewer.supabase.from('applications').select('id, status, created_at')
        .eq('user_id', viewer.userId).eq('previous_application_id', summary.id)
        .order('created_at', { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (previous.error || next.error) {
      logFailure('getApplication', previous.error ?? next.error);
      return { ok: false, error: 'failed' };
    }
    return {
      ok: true,
      data: { ...summary, previousAttempt: toAttemptLink(previous.data), nextAttempt: toAttemptLink(next.data) },
    };
  } catch (error) {
    logFailure('getApplication', error);
    return { ok: false, error: 'failed' };
  }
}

/** Same user, active status, created within the rolling 30 days, normalized company and role match. */
export async function findPotentialDuplicates(
  viewer: Viewer,
  input: Pick<ApplicationDetailsInput, 'companyName' | 'roleTitle'>,
  now = new Date(),
): Promise<ServiceResult<DuplicateMatch[]>> {
  try {
    // Normalization (trim/lowercase) cannot be expressed as a PostgREST filter, so fetch the bounded
    // 30-day window of active records and apply the shared rule from features/applications/duplicates.
    const { data, error } = await viewer.supabase
      .from('applications')
      .select('id, company_name, role_title, status, created_at')
      .eq('user_id', viewer.userId)
      .in('status', [...activeStatuses])
      .gte('created_at', duplicateWindowStart(now).toISOString())
      .order('created_at', { ascending: false })
      .limit(1000);
    if (error || !data) {
      logFailure('findPotentialDuplicates', error);
      return { ok: false, error: 'failed' };
    }
    const matches: DuplicateMatch[] = [];
    for (const row of data) {
      if (!isApplicationStatus(row.status)) continue;
      const candidate = { companyName: row.company_name, roleTitle: row.role_title, status: row.status, createdAt: row.created_at };
      if (isPotentialDuplicate(candidate, input, now)) matches.push({ id: row.id, ...candidate });
    }
    return { ok: true, data: matches };
  } catch (error) {
    logFailure('findPotentialDuplicates', error);
    return { ok: false, error: 'failed' };
  }
}

export type CreateOutcome =
  | { ok: true; id: string }
  | { ok: false; error: 'duplicates'; matches: DuplicateMatch[] }
  | { ok: false; error: ServiceFailure };

export async function createApplication(
  viewer: Viewer,
  input: CreateApplicationInput,
  options: { confirmDuplicate: boolean },
): Promise<CreateOutcome> {
  if (!options.confirmDuplicate) {
    const duplicates = await findPotentialDuplicates(viewer, input);
    if (!duplicates.ok) return duplicates;
    if (duplicates.data.length > 0) return { ok: false, error: 'duplicates', matches: duplicates.data };
  }
  try {
    const { data, error } = await saveApplication(viewer, input, { p_status: input.status });
    if (error || !data) return { ok: false, error: error ? rpcFailure('createApplication', error) : 'failed' };
    return { ok: true, id: data };
  } catch (error) {
    logFailure('createApplication', error);
    return { ok: false, error: 'failed' };
  }
}

/**
 * Edits details only. Status, dates, and ownership are never changed here, and editing details is
 * not an activity (D3): last_activity_at is unchanged. The company link follows company_name
 * through the applications_link_company trigger (D10).
 */
export async function updateApplicationDetails(
  viewer: Viewer,
  id: string,
  input: ApplicationDetailsInput,
): Promise<ServiceResult<{ id: string }>> {
  if (!isUuid(id)) return { ok: false, error: 'not-found' };
  try {
    const { data, error } = await saveApplication(viewer, input, { p_id: id });
    if (error) return { ok: false, error: rpcFailure('updateApplicationDetails', error) };
    if (!data) return { ok: false, error: 'not-found' };
    return { ok: true, data: { id: data } };
  } catch (error) {
    logFailure('updateApplicationDetails', error);
    return { ok: false, error: 'failed' };
  }
}

/**
 * Validates the transition (including the applied_at invariant) and then calls
 * change_application_status, which re-validates under a row lock and records the
 * status_changed activity in the same transaction.
 */
export async function changeStatus(viewer: Viewer, id: string, to: ApplicationStatus): Promise<ServiceResult<{ status: ApplicationStatus }>> {
  try {
    const current = await loadSummary(viewer, id);
    if (!current.ok) return current;
    const check = checkStatusChange(current.data, to);
    if (!check.ok) return { ok: false, error: check.reason === 'applied-date-required' ? 'applied-date-required' : 'invalid-transition' };

    const { data, error } = await viewer.supabase.rpc('change_application_status', {
      p_application_id: id,
      p_to_status: to,
    });
    if (error || !data || !isApplicationStatus(data.status)) {
      return { ok: false, error: error ? rpcFailure('changeStatus', error) : 'failed' };
    }
    return { ok: true, data: { status: data.status } };
  } catch (error) {
    logFailure('changeStatus', error);
    return { ok: false, error: 'failed' };
  }
}

export type ReapplyOutcome = CreateOutcome;

/** Creates a new linked attempt from a rejected, ghosted, or archived one. The earlier attempt is unchanged. */
export async function reapply(viewer: Viewer, previousId: string, options: { confirmDuplicate: boolean }): Promise<ReapplyOutcome> {
  try {
    const previous = await loadSummary(viewer, previousId);
    if (!previous.ok) return previous;
    if (!canReapply(previous.data.status)) return { ok: false, error: 'invalid-transition' };

    if (!options.confirmDuplicate) {
      const duplicates = await findPotentialDuplicates(viewer, previous.data);
      if (!duplicates.ok) return duplicates;
      if (duplicates.data.length > 0) return { ok: false, error: 'duplicates', matches: duplicates.data };
    }

    const { data, error } = await viewer.supabase.rpc('reapply_application', { p_previous_application_id: previousId });
    if (error || !data) return { ok: false, error: error ? rpcFailure('reapply', error) : 'failed' };
    return { ok: true, id: data.id };
  } catch (error) {
    logFailure('reapply', error);
    return { ok: false, error: 'failed' };
  }
}
