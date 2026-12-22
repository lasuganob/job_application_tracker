import { SEARCH_MAX } from '@/features/applications/list-params';

export const COMPANIES_PAGE_SIZE = 20;

export const companySorts = ['name', 'recent'] as const;
export type CompanySort = (typeof companySorts)[number];

export const companySortLabels: Record<CompanySort, string> = {
  name: 'Name (A–Z)',
  recent: 'Recently added',
};

export type CompanyListParams = { q: string; sort: CompanySort; page: number };

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

/** Parses untrusted URL parameters; unknown values fall back to defaults instead of erroring. */
export function parseCompanyListParams(raw: RawParams): CompanyListParams {
  const q = first(raw.q).trim().slice(0, SEARCH_MAX);
  const sortValue = first(raw.sort);
  const sort = companySorts.find((value) => value === sortValue) ?? 'name';
  const pageNumber = Number.parseInt(first(raw.page), 10);
  const page = Number.isSafeInteger(pageNumber) && pageNumber >= 1 ? pageNumber : 1;
  return { q, sort, page };
}

export function companyListParamsToQuery(params: CompanyListParams): string {
  const search = new URLSearchParams();
  if (params.q) search.set('q', params.q);
  if (params.sort !== 'name') search.set('sort', params.sort);
  if (params.page > 1) search.set('page', String(params.page));
  const query = search.toString();
  return query ? `?${query}` : '';
}
