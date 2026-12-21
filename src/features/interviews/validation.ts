import { wallTimeToInstant } from '@/lib/utils/dates';
import { hasErrors, optionalText, readText, type FieldErrors } from '@/lib/utils/form-data';

export const interviewOutcomes = ['scheduled', 'completed', 'cancelled', 'no_show'] as const;
export type InterviewOutcome = (typeof interviewOutcomes)[number];

export const interviewOutcomeLabels: Record<InterviewOutcome, string> = {
  scheduled: 'Scheduled',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No-show',
};

export function isInterviewOutcome(value: unknown): value is InterviewOutcome {
  return typeof value === 'string' && interviewOutcomes.some((outcome) => outcome === value);
}

export const INTERVIEW_LIMITS = { type: 100, interviewer: 200, url: 2000, location: 300, notes: 5000 } as const;

export type InterviewInput = {
  interviewType: string | null;
  scheduledAt: string | null;
  interviewerName: string | null;
  meetingUrl: string | null;
  location: string | null;
  notes: string | null;
};

export type InterviewField = keyof InterviewInput | 'outcome';

/** Accepts only absolute http(s) URLs so a stored link can never run script when clicked. */
export function parseMeetingUrl(value: string): { value: string | null; error?: string } {
  const trimmed = value.trim();
  if (!trimmed) return { value: null };
  if (trimmed.length > INTERVIEW_LIMITS.url) return { value: trimmed, error: `Use ${INTERVIEW_LIMITS.url} characters or fewer.` };
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return { value: trimmed, error: 'Enter a link that starts with https:// or http://.' };
    return { value: url.toString() };
  } catch {
    return { value: trimmed, error: 'Enter a full link, such as https://meet.example.com/abc.' };
  }
}

export function validateInterview(
  formData: FormData,
  timeZone: string,
  options: { requireOutcome: boolean },
): { ok: true; value: InterviewInput & { outcome: InterviewOutcome } } | { ok: false; fieldErrors: FieldErrors<InterviewField> } {
  const interviewType = optionalText(readText(formData, 'interviewType'), INTERVIEW_LIMITS.type);
  const interviewerName = optionalText(readText(formData, 'interviewerName'), INTERVIEW_LIMITS.interviewer);
  const location = optionalText(readText(formData, 'location'), INTERVIEW_LIMITS.location);
  const notes = optionalText(readText(formData, 'notes'), INTERVIEW_LIMITS.notes);
  const meetingUrl = parseMeetingUrl(readText(formData, 'meetingUrl'));
  const scheduledRaw = readText(formData, 'scheduledAt').trim();
  const scheduledAt = scheduledRaw ? wallTimeToInstant(scheduledRaw, timeZone) : null;
  const outcomeRaw = readText(formData, 'outcome');
  const outcome: InterviewOutcome | null = options.requireOutcome ? (isInterviewOutcome(outcomeRaw) ? outcomeRaw : null) : 'scheduled';

  const fieldErrors: FieldErrors<InterviewField> = {
    interviewType: interviewType.error,
    interviewerName: interviewerName.error,
    location: location.error,
    notes: notes.error,
    meetingUrl: meetingUrl.error,
    scheduledAt: scheduledRaw && !scheduledAt ? 'Enter a valid date and time.' : undefined,
    outcome: outcome ? undefined : 'Choose an outcome.',
  };
  if (hasErrors(fieldErrors) || !outcome) return { ok: false, fieldErrors };

  return {
    ok: true,
    value: {
      interviewType: interviewType.value,
      scheduledAt: scheduledAt ? scheduledAt.toISOString() : null,
      interviewerName: interviewerName.value,
      meetingUrl: meetingUrl.value,
      location: location.value,
      notes: notes.value,
      outcome,
    },
  };
}
