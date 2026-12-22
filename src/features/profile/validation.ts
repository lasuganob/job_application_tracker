import { isValidTimeZone } from '@/lib/utils/dates';
import { validateImage, type ValidImage } from '@/lib/utils/file-upload';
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

/** 2 MB, matching the avatars Storage bucket limit (P2). */
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_SIZE_MESSAGE = 'Choose an image that is 2 MB or smaller.';

/** PNG, JPEG, or WebP up to 2 MB, decided by the file content (P2). SVG is rejected. */
export function validateAvatar(file: { size: number; bytes: Uint8Array } | null): { ok: true; value: ValidImage } | { ok: false; error: string } {
  return validateImage(file, AVATAR_MAX_BYTES, AVATAR_SIZE_MESSAGE);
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
