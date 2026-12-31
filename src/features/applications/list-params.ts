import { isUuid } from '@/lib/utils/form-data';
import { isApplicationStatus, type ApplicationStatus } from './application-status';

export const APPLICATIONS_PAGE_SIZE = 20;
export const SEARCH_MAX = 100;

export const listSorts = ['created', 'activity', 'company'] as const;
export type ListSort = (typeof listSorts)[number];

export const listSortLabels: Record<ListSort, string> = {
  created: 'Newest added',
  activity: 'Most recent activity',
  company: 'Company (A–Z)',
};

export type ListParams = {
  q: string;
  statuses: ApplicationStatus[];
  tags: string[];
  sort: ListSort;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

function all(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}

/** Parses untrusted URL parameters; unknown values fall back to defaults instead of erroring. */
export function parseListParams(raw: RawParams): ListParams {
  const q = first(raw.q).trim().slice(0, SEARCH_MAX);
  const statuses = [...new Set(all(raw.status).filter(isApplicationStatus))];
  const sortValue = first(raw.sort);
  const sort = listSorts.find((value) => value === sortValue) ?? 'created';
  const pageNumber = Number.parseInt(first(raw.page), 10);
  const page = Number.isSafeInteger(pageNumber) && pageNumber >= 1 ? pageNumber : 1;
  const tags = [...new Set(all(raw.tag).filter(isUuid).map(id => id.toLowerCase()))];
  return { q, statuses, tags, sort, page };
}

export function listParamsToQuery(params: ListParams): string {
  const search = new URLSearchParams();
  if (params.q) search.set('q', params.q);
  for (const status of params.statuses) search.append('status', status);
  for (const id of params.tags) search.append('tag', id);
  if (params.sort !== 'created') search.set('sort', params.sort);
  if (params.page > 1) search.set('page', String(params.page));
  const query = search.toString();
  return query ? `?${query}` : '';
}

export function hasActiveFilters(params: ListParams): boolean {
  return params.q !== '' || params.statuses.length > 0 || params.tags.length > 0;
}

/** Escapes LIKE wildcards so user input is matched literally. */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

/** Quotes a value for a PostgREST `or` filter so commas and parentheses cannot alter the filter. */
export function quotePostgrestValue(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}
