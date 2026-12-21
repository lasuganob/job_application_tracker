import { describe, expect, it } from 'vitest';
import { escapeLikePattern, listParamsToQuery, parseListParams, quotePostgrestValue } from './list-params';

describe('parseListParams', () => {
  it('uses defaults for empty input', () => {
    expect(parseListParams({})).toEqual({ q: '', statuses: [], sort: 'created', page: 1 });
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

  it('round-trips through the query string', () => {
    const params = { q: 'acme & co', statuses: ['applied' as const, 'interview' as const], sort: 'company' as const, page: 3 };
    const query = new URLSearchParams(listParamsToQuery(params));
    expect(parseListParams({ q: query.get('q') ?? undefined, status: query.getAll('status'), sort: query.get('sort') ?? undefined, page: query.get('page') ?? undefined })).toEqual(params);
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
