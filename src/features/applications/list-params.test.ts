import { describe, expect, it } from 'vitest';
import { hasActiveFilters, escapeLikePattern, listParamsToQuery, parseListParams, quotePostgrestValue } from './list-params';

describe('parseListParams', () => {
  it('uses defaults for empty input', () => {
    expect(parseListParams({})).toEqual({ q: '', statuses: [], tags: [], sort: 'created', page: 1 });
  });

  it('keeps only known statuses, without duplicates', () => {
    expect(parseListParams({ status: ['applied', 'bogus', 'applied', 'offer'] }).statuses).toEqual(['applied', 'offer']);
  });

  it.each(['0', '-2', 'abc', '1.5x', '99999999999999999999'])('falls back to page 1 for %j', (page) => {
    expect(parseListParams({ page }).page).toBe(1);
  });

  it('ignores unknown sorts and trims/limits search', () => {
    const params = parseListParams({ sort: 'drop table', q: `  ${'x'.repeat(150)}  ` });
    expect(params.sort).toBe('created');
    expect(params.q).toHaveLength(100);
  });

  it('recognizes tag-only searches and drops malformed and repeated IDs', () => {
    const id = 'aaaaaaaa-0000-4000-8000-000000000001';
    const params = parseListParams({ tag: [id, id.toUpperCase(), 'invalid'] });
    expect(params.tags).toEqual([id]);
    expect(hasActiveFilters(params)).toBe(true);
    expect(hasActiveFilters(parseListParams({}))).toBe(false);
  });

  it('round-trips through the query string', () => {
    const params = { tags: ['aaaaaaaa-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000002'], q: 'acme & co', statuses: ['applied' as const, 'interview' as const], sort: 'company' as const, page: 3 };
    const query = new URLSearchParams(listParamsToQuery(params));
    expect(parseListParams({ tag: query.getAll('tag'), q: query.get('q') ?? undefined, status: query.getAll('status'), sort: query.get('sort') ?? undefined, page: query.get('page') ?? undefined })).toEqual(params);
  });
});

describe('search escaping', () => {
  it('escapes LIKE wildcards', () => {
    expect(escapeLikePattern('100%_off\\')).toBe('100\\%\\_off\\\\');
  });

  it('quotes values for PostgREST or-filters', () => {
    expect(quotePostgrestValue('%a,b(c)"d%')).toBe('"%a,b(c)\\"d%"');
  });
});
