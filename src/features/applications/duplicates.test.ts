import { describe, expect, it } from 'vitest';
import { applicationStatuses } from './application-status';
import { isPotentialDuplicate, normalizeCompany, normalizeRole } from './duplicates';

const now = new Date('2026-12-21T12:00:00Z');
const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
const base = { companyName: 'Acme', roleTitle: 'Engineer', status: 'applied' as const, createdAt: daysAgo(1) };
const input = { companyName: 'Acme', roleTitle: 'Engineer' };

describe('normalization', () => {
  it('trims and lowercases company names', () => {
    expect(normalizeCompany('  ACME Corp ')).toBe('acme corp');
  });

  it('only trims role titles', () => {
    expect(normalizeRole('  Senior Engineer ')).toBe('Senior Engineer');
  });

  it('matches companies across case and surrounding whitespace', () => {
    expect(isPotentialDuplicate({ ...base, companyName: '  acme ' }, input, now)).toBe(true);
  });

  it('treats role titles with different case as different roles', () => {
    expect(isPotentialDuplicate({ ...base, roleTitle: 'engineer' }, input, now)).toBe(false);
  });

  it('does not strip punctuation or inner whitespace', () => {
    expect(isPotentialDuplicate({ ...base, companyName: 'Acme, Inc.' }, { ...input, companyName: 'Acme Inc' }, now)).toBe(false);
    expect(isPotentialDuplicate({ ...base, companyName: 'Ac  me' }, input, now)).toBe(false);
  });
});

describe('statuses', () => {
  for (const status of applicationStatuses) {
    const active = ['wishlist', 'applied', 'interview', 'offer'].includes(status);
    it(`${status} ${active ? 'triggers' : 'does not trigger'} the guard`, () => {
      expect(isPotentialDuplicate({ ...base, status }, input, now)).toBe(active);
    });
  }
});

describe('30-day rolling lookback', () => {
  it('matches a record created 29 days ago', () => {
    expect(isPotentialDuplicate({ ...base, createdAt: daysAgo(29) }, input, now)).toBe(true);
  });

  it('matches a record created exactly 30 days ago', () => {
    expect(isPotentialDuplicate({ ...base, createdAt: daysAgo(30) }, input, now)).toBe(true);
  });

  it('ignores a record created 30 days and 1 second ago', () => {
    const justOutside = new Date(now.getTime() - 30 * 86_400_000 - 1000).toISOString();
    expect(isPotentialDuplicate({ ...base, createdAt: justOutside }, input, now)).toBe(false);
  });

  it('ignores a record created 31 days ago', () => {
    expect(isPotentialDuplicate({ ...base, createdAt: daysAgo(31) }, input, now)).toBe(false);
  });
});
