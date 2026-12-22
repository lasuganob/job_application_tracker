'use server';

import { revalidatePath } from 'next/cache';
import type { ConfirmActionState } from '@/components/ui/dialog';
import { signedOutMessage } from '@/features/applications/messages';
import { readUploadedFile } from '@/lib/utils/file-upload';
import { readText } from '@/lib/utils/form-data';
import { getActionViewer } from '@/services/current-user';
import { removeAvatar, setAvatar, updateProfile } from '@/services/profile-service';
import { passwordErrorMessage } from './password-errors';
import { validateAvatar, validateNewPassword, validateProfile } from './validation';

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

export type AvatarFormState = {
  status: 'idle' | 'error' | 'success';
  fieldError?: string;
  formError?: string;
  message?: string;
};

/** Uploading is assigning: a valid photo becomes the viewer's photo, replacing any previous one. */
export async function uploadAvatarAction(_state: AvatarFormState, formData: FormData): Promise<AvatarFormState> {
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', formError: signedOutMessage };

  const file = readUploadedFile(formData, 'photo');
  const bytes = file ? new Uint8Array(await file.arrayBuffer()) : new Uint8Array();
  const photo = validateAvatar(file ? { size: file.size, bytes } : null);
  if (!photo.ok) return { status: 'error', fieldError: photo.error };

  const result = await setAvatar(viewer, photo.value, bytes);
  if (!result.ok) return { status: 'error', formError: 'We couldn’t upload your photo. Please try again.' };

  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Photo saved.' };
}

export async function removeAvatarAction(): Promise<ConfirmActionState> {
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', message: signedOutMessage };

  const result = await removeAvatar(viewer);
  if (!result.ok) return { status: 'error', message: 'We couldn’t remove your photo. Please try again.' };

  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Photo removed.' };
}
