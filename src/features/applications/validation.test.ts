import { describe, expect, it } from 'vitest';
import { COMPANY_NAME_MAX, validateCreateApplication } from './validation';

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe('validateCreateApplication', () => {
  it('accepts and trims valid input', () => {
    expect(validateCreateApplication(form({ companyName: '  Acme ', roleTitle: ' Engineer ', status: 'applied' })))
      .toEqual({ ok: true, value: { companyName: 'Acme', roleTitle: 'Engineer', status: 'applied' } });
  });

  it('rejects blank and whitespace-only values', () => {
    const result = validateCreateApplication(form({ companyName: '   ', roleTitle: '', status: 'wishlist' }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.companyName).toBeTruthy();
      expect(result.fieldErrors.roleTitle).toBeTruthy();
    }
  });

  it('rejects values that are too long', () => {
    const result = validateCreateApplication(form({ companyName: 'a'.repeat(COMPANY_NAME_MAX + 1), roleTitle: 'Engineer', status: 'applied' }));
    expect(result.ok).toBe(false);
  });

  it.each(['interview', 'offer', 'accepted', 'bogus', ''])('rejects starting status %j', (status) => {
    const result = validateCreateApplication(form({ companyName: 'Acme', roleTitle: 'Engineer', status }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.status).toBeTruthy();
  });

  it('rejects missing fields', () => {
    expect(validateCreateApplication(new FormData()).ok).toBe(false);
  });
});
