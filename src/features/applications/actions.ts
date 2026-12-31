'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ConfirmActionState } from '@/components/ui/dialog';
import { readText } from '@/lib/utils/form-data';
import { logActivity } from '@/services/activity-service';
import { getActionViewer, loadProfile } from '@/services/current-user';
import {
  changeStatus,
  createApplication,
  reapply,
  updateApplicationDetails,
  type DuplicateMatch,
} from '@/services/application-service';
import { activityTypeLabels } from './activity-types';
import { validateLogActivity } from './activity-validation';
import { applicationStatusLabels, isApplicationStatus } from './application-status';
import { failureMessages, signedOutMessage } from './messages';
import { validateApplicationDetails, validateCreateApplication } from './validation';

export type ApplicationFormField = 'companyName' | 'roleTitle' | 'status' | 'source' | 'jobUrl' | 'priority' | 'notes' | 'resumeId';
export type ApplicationFormValues = Record<ApplicationFormField, string>;

export type ApplicationFormState = {
  status: 'idle' | 'error' | 'duplicates';
  /** What was submitted, so input survives validation errors and the duplicate-confirm round-trip. */
  values?: ApplicationFormValues;
  fieldErrors?: Partial<Record<ApplicationFormField | 'tagIds', string>>;
  formError?: string;
  duplicates?: DuplicateMatch[];
};

function submittedValues(formData: FormData): ApplicationFormValues {
  return {
    companyName: readText(formData, 'companyName'),
    roleTitle: readText(formData, 'roleTitle'),
    status: readText(formData, 'status'),
    source: readText(formData, 'source'),
    jobUrl: readText(formData, 'jobUrl'),
    priority: readText(formData, 'priority'),
    notes: readText(formData, 'notes'),
    resumeId: readText(formData, 'resumeId'),
  };
}

const invalidResumeError = { resumeId: 'Choose a resume from the list.' };

export async function createApplicationAction(_state: ApplicationFormState, formData: FormData): Promise<ApplicationFormState> {
  const values = submittedValues(formData);
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', values, formError: signedOutMessage };

  const input = validateCreateApplication(formData);
  if (!input.ok) return { status: 'error', values, fieldErrors: input.fieldErrors };

  const result = await createApplication(viewer, input.value, { confirmDuplicate: readText(formData, 'confirmDuplicate') === 'yes' });
  if (!result.ok) {
    if (result.error === 'duplicates') return { status: 'duplicates', values, duplicates: result.matches };
    if (result.error === 'invalid-resume') return { status: 'error', values, fieldErrors: invalidResumeError };
    return { status: 'error', values, formError: failureMessages[result.error] };
  }

  revalidatePath('/', 'layout');
  redirect(`/applications/${result.id}?notice=created`);
}

export async function updateApplicationAction(_state: ApplicationFormState, formData: FormData): Promise<ApplicationFormState> {
  const values = submittedValues(formData);
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', values, formError: signedOutMessage };

  const input = validateApplicationDetails(formData);
  if (!input.ok) return { status: 'error', values, fieldErrors: input.fieldErrors };

  const id = readText(formData, 'id');
  const result = await updateApplicationDetails(viewer, id, input.value);
  if (!result.ok) {
    if (result.error === 'invalid-resume') return { status: 'error', values, fieldErrors: invalidResumeError };
    return { status: 'error', values, formError: failureMessages[result.error] };
  }

  revalidatePath('/', 'layout');
  redirect(`/applications/${result.data.id}?notice=updated`);
}

export async function changeStatusAction(_state: ConfirmActionState, formData: FormData): Promise<ConfirmActionState> {
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', message: signedOutMessage };

  const to = readText(formData, 'toStatus');
  if (!isApplicationStatus(to)) return { status: 'error', message: failureMessages['invalid-transition'] };

  const result = await changeStatus(viewer, readText(formData, 'id'), to);
  if (!result.ok) return { status: 'error', message: failureMessages[result.error] };

  revalidatePath('/', 'layout');
  return { status: 'success', message: `Status changed to ${applicationStatusLabels[result.data.status]}.` };
}

export type ReapplyState = { status: 'idle' | 'error' | 'duplicates'; formError?: string; duplicates?: DuplicateMatch[] };

export async function reapplyAction(_state: ReapplyState, formData: FormData): Promise<ReapplyState> {
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', formError: signedOutMessage };

  const result = await reapply(viewer, readText(formData, 'id'), { confirmDuplicate: readText(formData, 'confirmDuplicate') === 'yes' });
  if (!result.ok) {
    if (result.error === 'duplicates') return { status: 'duplicates', duplicates: result.matches };
    return { status: 'error', formError: failureMessages[result.error] };
  }

  revalidatePath('/', 'layout');
  redirect(`/applications/${result.id}?notice=reapplied`);
}

export type ActivityFormState = {
  status: 'idle' | 'error' | 'success';
  values?: { type: string; description: string; occurredAt: string };
  fieldErrors?: { type?: string; description?: string; occurredAt?: string };
  formError?: string;
  message?: string;
};

export async function logActivityAction(_state: ActivityFormState, formData: FormData): Promise<ActivityFormState> {
  const values = {
    type: readText(formData, 'type'),
    description: readText(formData, 'description'),
    occurredAt: readText(formData, 'occurredAt'),
  };
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', values, formError: signedOutMessage };

  const profile = await loadProfile(viewer);
  if (profile.loadFailed) return { status: 'error', values, formError: 'Your timezone couldn’t be loaded, so the time can’t be saved. Please try again.' };

  const input = validateLogActivity(formData, profile.timezone, new Date());
  if (!input.ok) return { status: 'error', values, fieldErrors: input.fieldErrors };

  const result = await logActivity(viewer, readText(formData, 'applicationId'), input.value);
  if (!result.ok) return { status: 'error', values, formError: failureMessages[result.error] };

  revalidatePath('/', 'layout');
  return { status: 'success', message: `${activityTypeLabels[input.value.type]} logged.` };
}

/** One-click logging from the follow-ups page. Records the activity as happening now. */
export async function quickLogActivityAction(_state: ConfirmActionState, formData: FormData): Promise<ConfirmActionState> {
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', message: signedOutMessage };

  const type = readText(formData, 'type');
  if (type !== 'follow_up_sent' && type !== 'employer_response') {
    return { status: 'error', message: 'That activity can’t be logged from here.' };
  }

  const result = await logActivity(viewer, readText(formData, 'applicationId'), {
    type,
    description: null,
    occurredAt: new Date().toISOString(),
  });
  if (!result.ok) return { status: 'error', message: failureMessages[result.error] };

  revalidatePath('/', 'layout');
  return { status: 'success', message: `${activityTypeLabels[type]} logged.` };
}
