'use server';

import { revalidatePath } from 'next/cache';
import { signedOutMessage } from '@/features/applications/messages';
import { readText } from '@/lib/utils/form-data';
import { getActionViewer } from '@/services/current-user';
import { updateProfile } from '@/services/profile-service';
import { passwordErrorMessage } from './password-errors';
import { validateNewPassword, validateProfile } from './validation';

export type AccountFormState = {
  status: 'idle' | 'error' | 'success';
  values?: Record<string, string>;
  fieldErrors?: Partial<Record<string, string>>;
  formError?: string;
  message?: string;
};

export async function updateProfileAction(_state: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const values = { fullName: readText(formData, 'fullName'), timezone: readText(formData, 'timezone') };
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', values, formError: signedOutMessage };

  const input = validateProfile(formData);
  if (!input.ok) return { status: 'error', values, fieldErrors: input.fieldErrors };

  const result = await updateProfile(viewer, input.value);
  if (!result.ok) return { status: 'error', values, formError: 'We couldn’t save your profile. Please try again.' };

  revalidatePath('/', 'layout');
  return { status: 'success', values, message: 'Profile saved.' };
}

export async function changePasswordAction(_state: AccountFormState, formData: FormData): Promise<AccountFormState> {
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', formError: signedOutMessage };

  const input = validateNewPassword(formData);
  if (!input.ok) return { status: 'error', fieldErrors: input.fieldErrors };

  try {
    const { error } = await viewer.supabase.auth.updateUser({ password: input.value.password });
    if (error) return { status: 'error', formError: passwordErrorMessage(error.code) };
  } catch {
    return { status: 'error', formError: passwordErrorMessage(undefined) };
  }
  return { status: 'success', message: 'Password changed.' };
}
