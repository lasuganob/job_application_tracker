import { describe, expect, it } from 'vitest';
import { companyListParamsToQuery, parseCompanyListParams } from './list-params';

describe('parseCompanyListParams', () => {
  it('uses defaults for empty input', () => {
    expect(parseCompanyListParams({})).toEqual({ q: '', sort: 'name', page: 1 });
  });

  it.each(['size', 'drop table', '', 'NAME'])('falls back to sorting by name for %j', (sort) => {
    expect(parseCompanyListParams({ sort }).sort).toBe('name');
  });

  it('accepts the recent sort', () => {
    expect(parseCompanyListParams({ sort: 'recent' }).sort).toBe('recent');
  });

  it.each(['0', '-2', 'abc', '99999999999999999999'])('falls back to page 1 for %j', (page) => {
    expect(parseCompanyListParams({ page }).page).toBe(1);
  });

  it('keeps a valid page and uses the first of repeated values', () => {
    expect(parseCompanyListParams({ page: ['3', '5'] }).page).toBe(3);
  });

  it('trims and limits the search', () => {
    expect(parseCompanyListParams({ q: `  ${'x'.repeat(150)}  ` }).q).toHaveLength(100);
  });

  it('round-trips through the query string and omits defaults', () => {
    const params = { q: 'acme & co', sort: 'recent' as const, page: 2 };
    const query = new URLSearchParams(companyListParamsToQuery(params));
    expect(parseCompanyListParams(Object.fromEntries(query))).toEqual(params);
    expect(companyListParamsToQuery({ q: '', sort: 'name', page: 1 })).toBe('');
  });
});
