'use server';

import { revalidatePath } from 'next/cache';
import { failureMessages, signedOutMessage } from '@/features/applications/messages';
import { readText } from '@/lib/utils/form-data';
import { getActionViewer, loadProfile } from '@/services/current-user';
import { scheduleInterview, updateInterview } from '@/services/interview-service';
import { validateInterview } from './validation';

export type InterviewFormState = {
  status: 'idle' | 'error' | 'success';
  values?: Record<string, string>;
  fieldErrors?: Partial<Record<string, string>>;
  formError?: string;
  message?: string;
  /** Changes on every success so forms can reset and dialogs can close. */
  successId?: number;
};

const fields = ['interviewType', 'scheduledAt', 'interviewerName', 'meetingUrl', 'location', 'notes', 'outcome'] as const;

export async function saveInterviewAction(_state: InterviewFormState, formData: FormData): Promise<InterviewFormState> {
  const values = Object.fromEntries(fields.map((field) => [field, readText(formData, field)]));
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', values, formError: signedOutMessage };

  const profile = await loadProfile(viewer);
  if (profile.loadFailed) return { status: 'error', values, formError: 'Your timezone couldn’t be loaded, so the time can’t be saved. Please try again.' };

  const interviewId = readText(formData, 'interviewId');
  const input = validateInterview(formData, profile.timezone, { requireOutcome: interviewId !== '' });
  if (!input.ok) return { status: 'error', values, fieldErrors: input.fieldErrors };

  const result = interviewId
    ? await updateInterview(viewer, interviewId, input.value)
    : await scheduleInterview(viewer, readText(formData, 'applicationId'), input.value);
  if (!result.ok) return { status: 'error', values, formError: failureMessages[result.error] };

  revalidatePath('/', 'layout');
  return { status: 'success', message: interviewId ? 'Interview updated.' : 'Interview added.', successId: Date.now() };
}
