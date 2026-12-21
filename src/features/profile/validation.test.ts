import { describe, expect, it } from 'vitest';
import { validateNewPassword, validateProfile } from './validation';

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe('validateProfile', () => {
  it('accepts a valid name and timezone', () => {
    expect(validateProfile(form({ fullName: '  Sam Rivera ', timezone: 'America/New_York' })))
      .toEqual({ ok: true, value: { fullName: 'Sam Rivera', timezone: 'America/New_York' } });
  });

  it('allows clearing the name', () => {
    expect(validateProfile(form({ fullName: '', timezone: 'Asia/Manila' }))).toEqual({ ok: true, value: { fullName: null, timezone: 'Asia/Manila' } });
  });

  it.each(['', 'Nowhere/City', 'GMT+8', 'asia/manila'])('rejects timezone %j', (timezone) => {
    const result = validateProfile(form({ fullName: 'Sam', timezone }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.timezone).toBeTruthy();
  });

  it('rejects an overlong name', () => {
    expect(validateProfile(form({ fullName: 'x'.repeat(101), timezone: 'UTC' })).ok).toBe(false);
  });
});

describe('validateNewPassword', () => {
  it('requires a password and a matching confirmation', () => {
    expect(validateNewPassword(form({ password: '', confirmPassword: '' })).ok).toBe(false);
    expect(validateNewPassword(form({ password: 'abc12345', confirmPassword: 'abc1234' })).ok).toBe(false);
    expect(validateNewPassword(form({ password: 'abc12345', confirmPassword: 'abc12345' }))).toEqual({ ok: true, value: { password: 'abc12345' } });
  });
});
