import { describe, expect, it } from 'vitest';
import { COMPANY_NAME_MAX, INDUSTRY_MAX, LOCATION_MAX, LOGO_MAX_BYTES, SUMMARY_MAX, validateCompany, validateLogo } from './validation';

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe('validateCompany', () => {
  it('accepts a name only, with every other field not set', () => {
    expect(validateCompany(form({ name: '  Acme Corp ' }))).toEqual({
      ok: true,
      value: { name: 'Acme Corp', websiteUrl: null, linkedinUrl: null, industry: null, location: null, summary: null },
    });
  });

  it.each(['', '   '])('requires a name (%j)', (name) => {
    const result = validateCompany(form({ name }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.name).toBe('Enter a company name.');
  });

  it('rejects a missing name field', () => {
    expect(validateCompany(new FormData()).ok).toBe(false);
  });

  it('accepts a 200-character name and rejects 201', () => {
    expect(validateCompany(form({ name: 'a'.repeat(COMPANY_NAME_MAX) })).ok).toBe(true);
    expect(validateCompany(form({ name: 'a'.repeat(COMPANY_NAME_MAX + 1) })).ok).toBe(false);
  });

  it('accepts http(s) website and LinkedIn links', () => {
    const result = validateCompany(form({ name: 'Acme', websiteUrl: 'https://acme.example', linkedinUrl: 'https://www.linkedin.com/company/acme' }));
    expect(result.ok && result.value.websiteUrl).toBe('https://acme.example/');
    expect(result.ok && result.value.linkedinUrl).toBe('https://www.linkedin.com/company/acme');
  });

  it.each(['javascript:alert(1)', 'acme.example', 'ftp://acme.example'])('rejects website and LinkedIn link %s', (url) => {
    const result = validateCompany(form({ name: 'Acme', websiteUrl: url, linkedinUrl: url }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.websiteUrl).toBeTruthy();
      expect(result.fieldErrors.linkedinUrl).toBeTruthy();
    }
  });

  it.each([
    ['industry', INDUSTRY_MAX],
    ['location', LOCATION_MAX],
    ['summary', SUMMARY_MAX],
  ] as const)('accepts %s at its limit and rejects one more', (field, max) => {
    expect(validateCompany(form({ name: 'Acme', [field]: 'a'.repeat(max) })).ok).toBe(true);
    const result = validateCompany(form({ name: 'Acme', [field]: 'a'.repeat(max + 1) }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors[field]).toBeTruthy();
  });

  it('keeps line breaks in the summary', () => {
    const result = validateCompany(form({ name: 'Acme', summary: 'Line one\nLine two' }));
    expect(result.ok && result.value.summary).toBe('Line one\nLine two');
  });
});

describe('validateLogo', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
  const webp = new TextEncoder().encode('RIFF\u0000\u0000\u0000\u0000WEBPVP8 ');
  const image = (bytes: Uint8Array, size = bytes.length) => ({ bytes, size });

  it.each([
    ['PNG', png, 'image/png', 'png'],
    ['JPEG', jpeg, 'image/jpeg', 'jpg'],
    ['WebP', webp, 'image/webp', 'webp'],
  ] as const)('accepts %s', (_label, bytes, contentType, extension) => {
    expect(validateLogo(image(bytes))).toEqual({ ok: true, value: { contentType, extension } });
  });

  it.each([
    ['SVG', new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>')],
    ['GIF', new TextEncoder().encode('GIF89a')],
    ['PDF', new TextEncoder().encode('%PDF-1.7')],
    ['a PNG-named file with other content', new TextEncoder().encode('not an image')],
  ])('rejects %s', (_label, bytes) => {
    expect(validateLogo(image(bytes))).toEqual({ ok: false, error: 'Upload a PNG, JPEG, or WebP image.' });
  });

  it('accepts exactly 1 MB and rejects one byte more', () => {
    expect(validateLogo(image(png, LOGO_MAX_BYTES)).ok).toBe(true);
    expect(validateLogo(image(png, LOGO_MAX_BYTES + 1))).toEqual({ ok: false, error: 'Choose an image that is 1 MB or smaller.' });
  });

  it('rejects a missing or empty file', () => {
    expect(validateLogo(null).ok).toBe(false);
    expect(validateLogo(image(new Uint8Array(), 0)).ok).toBe(false);
  });
});
