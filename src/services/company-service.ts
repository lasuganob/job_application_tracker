import { isApplicationStatus, type ApplicationStatus } from '@/features/applications/application-status';
import { normalizeCompany } from '@/features/applications/duplicates';
import { escapeLikePattern } from '@/features/applications/list-params';
import { COMPANIES_PAGE_SIZE, type CompanyListParams } from '@/features/companies/list-params';
import type { CompanyInput, ValidLogo } from '@/features/companies/validation';
import { isUuid } from '@/lib/utils/form-data';
import { summaryColumns, toSummaries, type ApplicationSummary } from './application-service';
import type { Viewer } from './current-user';
import { logServiceFailure } from './service-log';
import { signStorageUrl, signStorageUrls } from './storage-urls';

// Every query filters by the viewer's user_id in addition to RLS. Storage calls use the
// session-bound server client, so the Storage policies (own folder only) apply too.

const BUCKET = 'company-logos';

export type CompanyFailure = 'not-found' | 'name-taken' | 'has-applications' | 'failed';
export type CompanyResult<T> = { ok: true; data: T } | { ok: false; error: CompanyFailure };

export type CompanySummary = {
  id: string;
  name: string;
  industry: string | null;
  location: string | null;
  logoUrl: string | null;
  applicationCount: number;
  latestStatus: ApplicationStatus | null;
};

export type CompanyDetail = CompanyInput & {
  id: string;
  logoUrl: string | null;
  hasLogo: boolean;
  applications: ApplicationSummary[];
};

export type CompanyPage = { rows: CompanySummary[]; total: number; page: number; pageCount: number };

const logFailure = (operation: string, error: unknown) => logServiceFailure('company-service', operation, error);

/** Signs many logo paths in one request. Missing or failed signatures become null (initials are shown). */
export function signLogoUrls(viewer: Viewer, paths: string[]): Promise<Map<string, string>> {
  return signStorageUrls(viewer, BUCKET, paths, 'company-service');
}

/** A signed link for one logo, or null if there is none or it could not be signed. */
export function signLogoUrl(viewer: Viewer, path: string | null): Promise<string | null> {
  return signStorageUrl(viewer, BUCKET, path, 'company-service');
}

export async function listCompanies(viewer: Viewer, params: CompanyListParams): Promise<CompanyResult<CompanyPage>> {
  try {
    const from = (params.page - 1) * COMPANIES_PAGE_SIZE;
    let query = viewer.supabase
      .from('companies')
      .select('id, name, industry, location, logo_path, applications(count), latest:applications(status, created_at)', { count: 'exact' })
      .eq('user_id', viewer.userId)
      .order('created_at', { referencedTable: 'latest', ascending: false })
      .limit(1, { referencedTable: 'latest' });

    if (params.q) query = query.ilike('name', `%${escapeLikePattern(params.q)}%`);
    query = params.sort === 'recent'
      ? query.order('created_at', { ascending: false })
      : query.order('name', { ascending: true });

    const { data, error, count } = await query.order('id').range(from, from + COMPANIES_PAGE_SIZE - 1);
    if (error || !data || count === null) {
      // PGRST103: requested range is past the end, e.g. a stale page number.
      if (error?.code === 'PGRST103') return { ok: true, data: { rows: [], total: count ?? 0, page: params.page, pageCount: 0 } };
      logFailure('listCompanies', error);
      return { ok: false, error: 'failed' };
    }

    const logoUrls = await signLogoUrls(viewer, data.flatMap((row) => (row.logo_path ? [row.logo_path] : [])));
    const rows = data.map((row): CompanySummary => {
      const latest = row.latest[0]?.status;
      return {
        id: row.id,
        name: row.name,
        industry: row.industry,
        location: row.location,
        logoUrl: row.logo_path ? logoUrls.get(row.logo_path) ?? null : null,
        applicationCount: row.applications[0]?.count ?? 0,
        latestStatus: isApplicationStatus(latest) ? latest : null,
      };
    });
    return { ok: true, data: { rows, total: count, page: params.page, pageCount: Math.ceil(count / COMPANIES_PAGE_SIZE) } };
  } catch (error) {
    logFailure('listCompanies', error);
    return { ok: false, error: 'failed' };
  }
}

export async function getCompany(viewer: Viewer, id: string): Promise<CompanyResult<CompanyDetail>> {
  if (!isUuid(id)) return { ok: false, error: 'not-found' };
  try {
    const [company, applications] = await Promise.all([
      viewer.supabase
        .from('companies')
        .select('id, name, website_url, linkedin_url, industry, location, summary, logo_path')
        .eq('user_id', viewer.userId)
        .eq('id', id)
        .maybeSingle(),
      viewer.supabase
        .from('applications')
        .select(summaryColumns)
        .eq('user_id', viewer.userId)
        .eq('company_id', id)
        .order('created_at', { ascending: false })
        .limit(500),
    ]);
    if (company.error || applications.error) {
      logFailure('getCompany', company.error ?? applications.error);
      return { ok: false, error: 'failed' };
    }
    if (!company.data) return { ok: false, error: 'not-found' };
    const rows = toSummaries(applications.data ?? []);
    if (!rows) return { ok: false, error: 'failed' };

    const row = company.data;
    return {
      ok: true,
      data: {
        id: row.id,
        name: row.name,
        websiteUrl: row.website_url,
        linkedinUrl: row.linkedin_url,
        industry: row.industry,
        location: row.location,
        summary: row.summary,
        logoUrl: await signLogoUrl(viewer, row.logo_path),
        hasLogo: row.logo_path !== null,
        applications: rows,
      },
    };
  } catch (error) {
    logFailure('getCompany', error);
    return { ok: false, error: 'failed' };
  }
}

/** True when another of the viewer's companies has the same normalized name (trim + lowercase). */
async function nameTaken(viewer: Viewer, name: string, exceptId?: string): Promise<boolean | null> {
  const { data, error } = await viewer.supabase
    .from('companies')
    .select('id, name')
    .eq('user_id', viewer.userId)
    .ilike('name', escapeLikePattern(name))
    .limit(20);
  if (error || !data) {
    logFailure('nameTaken', error);
    return null;
  }
  return data.some((row) => row.id !== exceptId && normalizeCompany(row.name) === normalizeCompany(name));
}

function toColumns(input: CompanyInput) {
  return {
    name: input.name,
    website_url: input.websiteUrl,
    linkedin_url: input.linkedinUrl,
    industry: input.industry,
    location: input.location,
    summary: input.summary,
  };
}

export async function createCompany(viewer: Viewer, input: CompanyInput): Promise<CompanyResult<{ id: string }>> {
  try {
    const taken = await nameTaken(viewer, input.name);
    if (taken === null) return { ok: false, error: 'failed' };
    if (taken) return { ok: false, error: 'name-taken' };

    const { data, error } = await viewer.supabase
      .from('companies')
      .insert({ ...toColumns(input), user_id: viewer.userId })
      .select('id')
      .single();
    if (error || !data) {
      // 23505: another company with the same normalized name was saved in the meantime.
      if (error?.code === '23505') return { ok: false, error: 'name-taken' };
      logFailure('createCompany', error);
      return { ok: false, error: 'failed' };
    }
    return { ok: true, data: { id: data.id } };
  } catch (error) {
    logFailure('createCompany', error);
    return { ok: false, error: 'failed' };
  }
}

/** Renaming also renames the company on every linked application, in the same transaction (D12). */
export async function updateCompany(viewer: Viewer, id: string, input: CompanyInput): Promise<CompanyResult<{ id: string }>> {
  if (!isUuid(id)) return { ok: false, error: 'not-found' };
  try {
    const taken = await nameTaken(viewer, input.name, id);
    if (taken === null) return { ok: false, error: 'failed' };
    if (taken) return { ok: false, error: 'name-taken' };

    const { data, error } = await viewer.supabase
      .from('companies')
      .update(toColumns(input))
      .eq('user_id', viewer.userId)
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) {
      if (error.code === '23505') return { ok: false, error: 'name-taken' };
      logFailure('updateCompany', error);
      return { ok: false, error: 'failed' };
    }
    if (!data) return { ok: false, error: 'not-found' };
    return { ok: true, data: { id: data.id } };
  } catch (error) {
    logFailure('updateCompany', error);
    return { ok: false, error: 'failed' };
  }
}

async function removeLogoObject(viewer: Viewer, path: string, operation: string) {
  const { error } = await viewer.supabase.storage.from(BUCKET).remove([path]);
  if (error) logFailure(`${operation} (orphaned file)`, error);
}

/** Deletes a company with no applications, then its logo file. The database refuses otherwise (D11). */
export async function deleteCompany(viewer: Viewer, id: string): Promise<CompanyResult<{ name: string }>> {
  if (!isUuid(id)) return { ok: false, error: 'not-found' };
  try {
    const { data, error } = await viewer.supabase
      .from('companies')
      .delete()
      .eq('user_id', viewer.userId)
      .eq('id', id)
      .select('name, logo_path')
      .maybeSingle();
    if (error) {
      // 23503: applications still reference this company (applications_company_same_user_fkey).
      if (error.code === '23503') return { ok: false, error: 'has-applications' };
      logFailure('deleteCompany', error);
      return { ok: false, error: 'failed' };
    }
    if (!data) return { ok: false, error: 'not-found' };
    if (data.logo_path) await removeLogoObject(viewer, data.logo_path, 'deleteCompany.remove');
    return { ok: true, data: { name: data.name } };
  } catch (error) {
    logFailure('deleteCompany', error);
    return { ok: false, error: 'failed' };
  }
}

async function loadLogoPath(viewer: Viewer, id: string): Promise<CompanyResult<{ logoPath: string | null }>> {
  const { data, error } = await viewer.supabase
    .from('companies')
    .select('logo_path')
    .eq('user_id', viewer.userId)
    .eq('id', id)
    .maybeSingle();
  if (error) {
    logFailure('loadLogoPath', error);
    return { ok: false, error: 'failed' };
  }
  if (!data) return { ok: false, error: 'not-found' };
  return { ok: true, data: { logoPath: data.logo_path } };
}

/**
 * Uploads a new logo under a fresh path (never overwriting), points the company at it, then removes
 * the previous file. If the company update fails, the new file is removed again.
 */
export async function setCompanyLogo(viewer: Viewer, id: string, logo: ValidLogo, bytes: Uint8Array): Promise<CompanyResult<null>> {
  if (!isUuid(id)) return { ok: false, error: 'not-found' };
  try {
    const current = await loadLogoPath(viewer, id);
    if (!current.ok) return current;

    const path = `${viewer.userId}/${id}/${crypto.randomUUID()}.${logo.extension}`;
    const storage = viewer.supabase.storage.from(BUCKET);
    const upload = await storage.upload(path, new Blob([new Uint8Array(bytes)], { type: logo.contentType }), {
      contentType: logo.contentType,
      upsert: false,
    });
    if (upload.error) {
      logFailure('setCompanyLogo.upload', upload.error);
      return { ok: false, error: 'failed' };
    }

    const { data, error } = await viewer.supabase
      .from('companies')
      .update({ logo_path: path })
      .eq('user_id', viewer.userId)
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error || !data) {
      if (error) logFailure('setCompanyLogo.update', error);
      await removeLogoObject(viewer, path, 'setCompanyLogo.cleanup');
      return { ok: false, error: error ? 'failed' : 'not-found' };
    }

    if (current.data.logoPath) await removeLogoObject(viewer, current.data.logoPath, 'setCompanyLogo.removePrevious');
    return { ok: true, data: null };
  } catch (error) {
    logFailure('setCompanyLogo', error);
    return { ok: false, error: 'failed' };
  }
}

export async function removeCompanyLogo(viewer: Viewer, id: string): Promise<CompanyResult<null>> {
  if (!isUuid(id)) return { ok: false, error: 'not-found' };
  try {
    const current = await loadLogoPath(viewer, id);
    if (!current.ok) return current;
    if (!current.data.logoPath) return { ok: true, data: null };

    const { error } = await viewer.supabase
      .from('companies')
      .update({ logo_path: null })
      .eq('user_id', viewer.userId)
      .eq('id', id);
    if (error) {
      logFailure('removeCompanyLogo', error);
      return { ok: false, error: 'failed' };
    }
    await removeLogoObject(viewer, current.data.logoPath, 'removeCompanyLogo.remove');
    return { ok: true, data: null };
  } catch (error) {
    logFailure('removeCompanyLogo', error);
    return { ok: false, error: 'failed' };
  }
}

/** Company names for the application form's suggestions. */
export async function listCompanyNames(viewer: Viewer): Promise<CompanyResult<string[]>> {
  try {
    const { data, error } = await viewer.supabase
      .from('companies')
      .select('name')
      .eq('user_id', viewer.userId)
      .order('name', { ascending: true })
      .limit(1000);
    if (error || !data) {
      logFailure('listCompanyNames', error);
      return { ok: false, error: 'failed' };
    }
    return { ok: true, data: data.map((row) => row.name) };
  } catch (error) {
    logFailure('listCompanyNames', error);
    return { ok: false, error: 'failed' };
  }
}
