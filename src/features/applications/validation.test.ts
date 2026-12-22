import { describe, expect, it } from 'vitest';
import { applicationPriorities, applicationSources } from './application-details';
import { COMPANY_NAME_MAX, NOTES_MAX, validateApplicationDetails, validateCreateApplication } from './validation';

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe('validateCreateApplication', () => {
  it('accepts and trims valid input', () => {
    expect(validateCreateApplication(form({ companyName: '  Acme ', roleTitle: ' Engineer ', status: 'applied' })))
      .toEqual({
        ok: true,
        value: { companyName: 'Acme', roleTitle: 'Engineer', status: 'applied', source: null, jobUrl: null, priority: null, notes: null, resumeId: null },
      });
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

describe('validateApplicationDetails: source, job link, priority, notes, resume', () => {
  const base = { companyName: 'Acme', roleTitle: 'Engineer' };

  function details(values: Record<string, string>) {
    return validateApplicationDetails(form({ ...base, ...values }));
  }

  it.each(applicationSources)('accepts source %s', (source) => {
    const result = details({ source });
    expect(result.ok && result.value.source).toBe(source);
  });

  it.each(applicationPriorities)('accepts priority %s', (priority) => {
    const result = details({ priority });
    expect(result.ok && result.value.priority).toBe(priority);
  });

  it('treats blank selects, link, notes, and resume as not set', () => {
    const result = details({ source: '', jobUrl: '  ', priority: '', notes: '', resumeId: '' });
    expect(result).toEqual({
      ok: true,
      value: { ...base, source: null, jobUrl: null, priority: null, notes: null, resumeId: null },
    });
  });

  it.each([
    ['source', 'facebook', 'Choose a source from the list.'],
    ['source', 'LinkedIn', 'Choose a source from the list.'],
    ['priority', 'urgent', 'Choose a priority from the list.'],
    ['priority', ' high', 'Choose a priority from the list.'],
  ] as const)('rejects unknown %s %j instead of dropping it', (field, value, message) => {
    const result = details({ [field]: value });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors[field]).toBe(message);
  });

  it('accepts an http(s) job link and rejects other schemes', () => {
    const ok = details({ jobUrl: 'https://jobs.example.com/123' });
    expect(ok.ok && ok.value.jobUrl).toBe('https://jobs.example.com/123');
    const bad = details({ jobUrl: 'javascript:alert(1)' });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.fieldErrors.jobUrl).toBeTruthy();
  });

  it('accepts notes at the limit and rejects one character more', () => {
    expect(details({ notes: 'a'.repeat(NOTES_MAX) }).ok).toBe(true);
    const tooLong = details({ notes: 'a'.repeat(NOTES_MAX + 1) });
    expect(tooLong.ok).toBe(false);
    if (!tooLong.ok) expect(tooLong.fieldErrors.notes).toBeTruthy();
  });

  it('treats whitespace-only notes as not set', () => {
    const result = details({ notes: ' \n\t ' });
    expect(result.ok && result.value.notes).toBeNull();
  });

  it('keeps line breaks inside notes and trims the ends', () => {
    const result = details({ notes: '  First line\n\nSecond line  \n' });
    expect(result.ok && result.value.notes).toBe('First line\n\nSecond line');
  });

  it('accepts a resume id that is a UUID and rejects other strings', () => {
    const id = '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b';
    const ok = details({ resumeId: id });
    expect(ok.ok && ok.value.resumeId).toBe(id);
    for (const resumeId of ['resume-1', '123', `${id}x`]) {
      const bad = details({ resumeId });
      expect(bad.ok).toBe(false);
      if (!bad.ok) expect(bad.fieldErrors.resumeId).toBe('Choose a resume from the list.');
    }
  });
});
