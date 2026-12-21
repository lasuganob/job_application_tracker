import { describe, expect, it } from 'vitest';
import { applicationStatuses, type ApplicationStatus } from './application-status';
import { allowedNextStatuses, canReapply, canTransition, checkStatusChange } from './transitions';

// The documented graph from business_logic.md section 1, written out independently of the implementation.
const allowed = new Set([
  'wishlist>applied', 'wishlist>archived',
  'applied>interview', 'applied>rejected', 'applied>ghosted', 'applied>archived',
  'interview>offer', 'interview>rejected', 'interview>ghosted',
  'offer>accepted', 'offer>declined',
]);

describe('canTransition', () => {
  for (const from of applicationStatuses) {
    for (const to of applicationStatuses) {
      const expected = allowed.has(`${from}>${to}`);
      it(`${from} -> ${to} is ${expected ? 'allowed' : 'rejected'}`, () => {
        expect(canTransition(from, to)).toBe(expected);
      });
    }
  }

  it('never allows wishlist to jump to interview or offer', () => {
    expect(canTransition('wishlist', 'interview')).toBe(false);
    expect(canTransition('wishlist', 'offer')).toBe(false);
  });

  it('treats accepted and declined as terminal', () => {
    expect(allowedNextStatuses('accepted')).toEqual([]);
    expect(allowedNextStatuses('declined')).toEqual([]);
  });

  it('does not offer re-application as an in-place transition', () => {
    for (const status of ['rejected', 'ghosted', 'archived'] as const) {
      expect(canTransition(status, 'applied')).toBe(false);
    }
  });
});

describe('canReapply', () => {
  it.each(applicationStatuses.map((status) => [status, ['rejected', 'ghosted', 'archived'].includes(status)] as const))(
    '%s -> %s',
    (status: ApplicationStatus, expected: boolean) => {
      expect(canReapply(status)).toBe(expected);
    },
  );
});

describe('checkStatusChange', () => {
  it('rejects leaving applied for a later stage without applied_at', () => {
    for (const to of ['interview', 'rejected', 'ghosted'] as const) {
      expect(checkStatusChange({ status: 'applied', appliedAt: null }, to)).toEqual({ ok: false, reason: 'applied-date-required' });
    }
  });

  it('allows archiving an applied record without applied_at', () => {
    expect(checkStatusChange({ status: 'applied', appliedAt: null }, 'archived')).toEqual({ ok: true });
  });

  it('allows progressing when applied_at exists', () => {
    expect(checkStatusChange({ status: 'applied', appliedAt: '2026-12-01T00:00:00Z' }, 'interview')).toEqual({ ok: true });
  });

  it('reports invalid transitions before the date check', () => {
    expect(checkStatusChange({ status: 'applied', appliedAt: null }, 'offer')).toEqual({ ok: false, reason: 'invalid-transition' });
  });
});
