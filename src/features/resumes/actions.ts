'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ConfirmActionState } from '@/components/ui/dialog';
import { signedOutMessage } from '@/features/applications/messages';
import { readUploadedFile } from '@/lib/utils/file-upload';
import { readText } from '@/lib/utils/form-data';
import { getActionViewer } from '@/services/current-user';
import { deleteResume, uploadResume } from '@/services/resume-service';
import { validateResumeFile } from './validation';

export type ResumeUploadState = {
  status: 'idle' | 'error' | 'success';
  fieldErrors?: { file?: string };
  formError?: string;
  message?: string;
  /** Changes on every success so the form can reset its file input. */
  successId?: number;
};

export async function uploadResumeAction(_state: ResumeUploadState, formData: FormData): Promise<ResumeUploadState> {
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', formError: signedOutMessage };

  const file = readUploadedFile(formData, 'file');
  const bytes = file ? new Uint8Array(await file.arrayBuffer()) : new Uint8Array();
  const input = validateResumeFile(file ? { name: file.name, size: file.size, bytes } : null);
  if (!input.ok) return { status: 'error', fieldErrors: { file: input.error } };

  const result = await uploadResume(viewer, input.value, bytes);
  if (!result.ok) return { status: 'error', formError: 'We couldn’t upload your resume. Please try again.' };

  revalidatePath('/', 'layout');
  return { status: 'success', message: `${input.value.fileName} uploaded.`, successId: Date.now() };
}

export async function deleteResumeAction(_state: ConfirmActionState, formData: FormData): Promise<ConfirmActionState> {
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', message: signedOutMessage };

  const result = await deleteResume(viewer, readText(formData, 'id'));
  if (!result.ok) {
    return {
      status: 'error',
      message: result.error === 'not-found'
        ? 'This resume no longer exists, or you don’t have access to it.'
        : 'We couldn’t delete this resume. Please try again.',
    };
  }

  revalidatePath('/', 'layout');
  // The deleted row disappears on re-render, so confirm on the page rather than in its dialog.
  redirect('/resumes?notice=deleted');
}
