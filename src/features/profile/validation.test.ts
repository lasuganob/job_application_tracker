import { describe, expect, it } from 'vitest';
import { AVATAR_MAX_BYTES, validateAvatar, validateNewPassword, validateProfile } from './validation';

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

describe('validateAvatar', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);

  it('accepts a PNG of exactly 2 MB and rejects one byte more', () => {
    expect(validateAvatar({ bytes: png, size: AVATAR_MAX_BYTES })).toEqual({ ok: true, value: { contentType: 'image/png', extension: 'png' } });
    expect(validateAvatar({ bytes: png, size: AVATAR_MAX_BYTES + 1 })).toEqual({ ok: false, error: 'Choose an image that is 2 MB or smaller.' });
  });

  it('rejects SVG, whatever it is called', () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>');
    expect(validateAvatar({ bytes: svg, size: svg.length })).toEqual({ ok: false, error: 'Upload a PNG, JPEG, or WebP image.' });
  });

  it('rejects a missing file', () => {
    expect(validateAvatar(null)).toEqual({ ok: false, error: 'Choose an image to upload.' });
  });
});
