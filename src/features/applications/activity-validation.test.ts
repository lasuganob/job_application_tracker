import { describe, expect, it } from 'vitest';
import { activityTypes } from './activity-types';
import { validateLogActivity } from './activity-validation';

const now = new Date('2026-12-21T04:00:00Z'); // 12:00 in Manila
const tz = 'Asia/Manila';

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe('validateLogActivity', () => {
  it.each(['employer_response', 'follow_up_sent', 'note'])('accepts manual type %s', (type) => {
    expect(validateLogActivity(form({ type, occurredAt: '2026-12-21T11:00' }), tz, now).ok).toBe(true);
  });

  it.each(activityTypes.filter((t) => !['employer_response', 'follow_up_sent', 'note'].includes(t)))(
    'rejects system type %s',
    (type) => {
      const result = validateLogActivity(form({ type, occurredAt: '2026-12-21T11:00' }), tz, now);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.fieldErrors.type).toBeTruthy();
    },
  );

  it('converts the wall time in the profile timezone', () => {
    const result = validateLogActivity(form({ type: 'note', occurredAt: '2026-12-21T11:00' }), tz, now);
    expect(result.ok && result.value.occurredAt).toBe('2026-12-21T03:00:00.000Z');
  });

  it('allows backdated entries', () => {
    expect(validateLogActivity(form({ type: 'note', occurredAt: '2025-01-01T09:00' }), tz, now).ok).toBe(true);
  });

  it('allows up to five minutes of clock skew but not more', () => {
    expect(validateLogActivity(form({ type: 'note', occurredAt: '2026-12-21T12:05' }), tz, now).ok).toBe(true);
    expect(validateLogActivity(form({ type: 'note', occurredAt: '2026-12-21T12:06' }), tz, now).ok).toBe(false);
  });

  it('turns a blank description into null and rejects overlong ones', () => {
    const blank = validateLogActivity(form({ type: 'note', occurredAt: '2026-12-21T11:00', description: '   ' }), tz, now);
    expect(blank.ok && blank.value.description).toBeNull();
    expect(validateLogActivity(form({ type: 'note', occurredAt: '2026-12-21T11:00', description: 'x'.repeat(2001) }), tz, now).ok).toBe(false);
  });

  it('rejects a missing or malformed time', () => {
    expect(validateLogActivity(form({ type: 'note' }), tz, now).ok).toBe(false);
    expect(validateLogActivity(form({ type: 'note', occurredAt: 'yesterday' }), tz, now).ok).toBe(false);
  });
});
