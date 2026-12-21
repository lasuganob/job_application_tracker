import { isValidTimeZone } from '@/lib/utils/dates';
import { hasErrors, optionalText, readText, type FieldErrors } from '@/lib/utils/form-data';

export const FULL_NAME_MAX = 100;

export type ProfileInput = { fullName: string | null; timezone: string };

export function validateProfile(formData: FormData): { ok: true; value: ProfileInput } | { ok: false; fieldErrors: FieldErrors<'fullName' | 'timezone'> } {
  const fullName = optionalText(readText(formData, 'fullName'), FULL_NAME_MAX);
  const timezone = readText(formData, 'timezone');
  const fieldErrors = {
    fullName: fullName.error,
    timezone: isValidTimeZone(timezone) ? undefined : 'Choose a timezone from the list.',
  };
  if (hasErrors(fieldErrors)) return { ok: false, fieldErrors };
  return { ok: true, value: { fullName: fullName.value, timezone } };
}

export type PasswordInput = { password: string };

/** Strength rules are enforced by Supabase Auth; this checks presence and confirmation only. */
export function validateNewPassword(formData: FormData): { ok: true; value: PasswordInput } | { ok: false; fieldErrors: FieldErrors<'password' | 'confirmPassword'> } {
  const password = readText(formData, 'password');
  const confirmPassword = readText(formData, 'confirmPassword');
  const fieldErrors = {
    password: password ? undefined : 'Enter a new password.',
    confirmPassword: password && password !== confirmPassword ? 'Passwords do not match.' : undefined,
  };
  if (hasErrors(fieldErrors)) return { ok: false, fieldErrors };
  return { ok: true, value: { password } };
}
