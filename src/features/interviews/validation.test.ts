import { describe, expect, it } from 'vitest';
import { validateInterview } from './validation';

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe('validateInterview', () => {
  it('accepts an interview with only optional fields blank and defaults the outcome to scheduled', () => {
    const result = validateInterview(form({}), 'Asia/Manila', { requireOutcome: false });
    expect(result).toEqual({
      ok: true,
      value: { interviewType: null, scheduledAt: null, interviewerName: null, meetingUrl: null, location: null, notes: null, outcome: 'scheduled' },
    });
  });

  it('reads the scheduled time in the profile timezone', () => {
    const result = validateInterview(form({ scheduledAt: '2026-12-28T14:00' }), 'Asia/Manila', { requireOutcome: false });
    expect(result.ok && result.value.scheduledAt).toBe('2026-12-28T06:00:00.000Z');
  });

  it.each(['completed', 'cancelled', 'no_show', 'scheduled'])('accepts outcome %s', (outcome) => {
    expect(validateInterview(form({ outcome }), 'UTC', { requireOutcome: true }).ok).toBe(true);
  });

  it.each(['', 'passed', 'COMPLETED'])('rejects outcome %j', (outcome) => {
    const result = validateInterview(form({ outcome }), 'UTC', { requireOutcome: true });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.outcome).toBeTruthy();
  });

  it('keeps a valid meeting link and treats a blank one as not provided', () => {
    const withLink = validateInterview(form({ meetingUrl: ' https://meet.example.com/abc ' }), 'UTC', { requireOutcome: false });
    expect(withLink.ok && withLink.value.meetingUrl).toBe('https://meet.example.com/abc');
    const blank = validateInterview(form({ meetingUrl: '   ' }), 'UTC', { requireOutcome: false });
    expect(blank.ok && blank.value.meetingUrl).toBeNull();
  });

  it.each(['data:text/html,hi', 'ftp://example.com', 'meet.example.com'])('rejects meeting link %s', (meetingUrl) => {
    const result = validateInterview(form({ meetingUrl }), 'UTC', { requireOutcome: false });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.meetingUrl).toBeTruthy();
  });

  it('rejects malformed times and unsafe links', () => {
    const result = validateInterview(form({ scheduledAt: 'tomorrow', meetingUrl: 'javascript:void(0)' }), 'UTC', { requireOutcome: false });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.scheduledAt).toBeTruthy();
      expect(result.fieldErrors.meetingUrl).toBeTruthy();
    }
  });
});
