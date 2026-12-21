import { wallTimeToInstant } from '@/lib/utils/dates';
import { hasErrors, optionalText, readText, type FieldErrors } from '@/lib/utils/form-data';
import { isManualActivityType, type ManualActivityType } from './activity-types';

export const ACTIVITY_DESCRIPTION_MAX = 2000;
/** Allowed clock skew for "now" entries (business_logic.md section 5). */
export const ACTIVITY_FUTURE_ALLOWANCE_MS = 5 * 60 * 1000;

export type LogActivityInput = { type: ManualActivityType; description: string | null; occurredAt: string };
type LogActivityField = 'type' | 'description' | 'occurredAt';

export function validateLogActivity(
  formData: FormData,
  timeZone: string,
  now: Date,
): { ok: true; value: LogActivityInput } | { ok: false; fieldErrors: FieldErrors<LogActivityField> } {
  const type = readText(formData, 'type');
  const description = optionalText(readText(formData, 'description'), ACTIVITY_DESCRIPTION_MAX);
  const occurredAt = wallTimeToInstant(readText(formData, 'occurredAt'), timeZone);

  const fieldErrors: FieldErrors<LogActivityField> = {
    type: isManualActivityType(type) ? undefined : 'Choose Employer response, Follow-up sent, or Note.',
    description: description.error,
    occurredAt: !occurredAt
      ? 'Enter a valid date and time.'
      : occurredAt.getTime() > now.getTime() + ACTIVITY_FUTURE_ALLOWANCE_MS
        ? 'The time can’t be in the future.'
        : undefined,
  };
  if (hasErrors(fieldErrors) || !isManualActivityType(type) || !occurredAt) return { ok: false, fieldErrors };
  return { ok: true, value: { type, description: description.value, occurredAt: occurredAt.toISOString() } };
}
