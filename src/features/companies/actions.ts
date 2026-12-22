'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ConfirmActionState } from '@/components/ui/dialog';
import { signedOutMessage } from '@/features/applications/messages';
import { readUploadedFile } from '@/lib/utils/file-upload';
import { readText } from '@/lib/utils/form-data';
import {
  createCompany,
  deleteCompany,
  removeCompanyLogo,
  setCompanyLogo,
  updateCompany,
  type CompanyFailure,
} from '@/services/company-service';
import { getActionViewer } from '@/services/current-user';
import { validateCompany, validateLogo, type CompanyField } from './validation';

const companyFailureMessages: Record<CompanyFailure, string> = {
  'not-found': 'This company no longer exists, or you don’t have access to it.',
  'name-taken': 'You already have a company with this name.',
  'has-applications': 'Companies with applications can’t be deleted.',
  failed: 'We couldn’t save your change. Please try again.',
};

export type CompanyFormValues = Record<CompanyField, string>;

export type CompanyFormState = {
  status: 'idle' | 'error';
  values?: CompanyFormValues;
  fieldErrors?: Partial<Record<CompanyField, string>>;
  formError?: string;
};

function submittedValues(formData: FormData): CompanyFormValues {
  return {
    name: readText(formData, 'name'),
    websiteUrl: readText(formData, 'websiteUrl'),
    linkedinUrl: readText(formData, 'linkedinUrl'),
    industry: readText(formData, 'industry'),
    location: readText(formData, 'location'),
    summary: readText(formData, 'summary'),
  };
}

function failureState(values: CompanyFormValues, error: CompanyFailure): CompanyFormState {
  if (error === 'name-taken') return { status: 'error', values, fieldErrors: { name: companyFailureMessages['name-taken'] } };
  return { status: 'error', values, formError: companyFailureMessages[error] };
}

export async function createCompanyAction(_state: CompanyFormState, formData: FormData): Promise<CompanyFormState> {
  const values = submittedValues(formData);
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', values, formError: signedOutMessage };

  const input = validateCompany(formData);
  if (!input.ok) return { status: 'error', values, fieldErrors: input.fieldErrors };

  const result = await createCompany(viewer, input.value);
  if (!result.ok) return failureState(values, result.error);

  revalidatePath('/', 'layout');
  redirect(`/companies/${result.data.id}?notice=created`);
}

export async function updateCompanyAction(_state: CompanyFormState, formData: FormData): Promise<CompanyFormState> {
  const values = submittedValues(formData);
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', values, formError: signedOutMessage };

  const input = validateCompany(formData);
  if (!input.ok) return { status: 'error', values, fieldErrors: input.fieldErrors };

  const result = await updateCompany(viewer, readText(formData, 'id'), input.value);
  if (!result.ok) return failureState(values, result.error);

  revalidatePath('/', 'layout');
  redirect(`/companies/${result.data.id}?notice=updated`);
}

/** The database refuses to delete a company that still has applications (D11), whatever the UI shows. */
export async function deleteCompanyAction(_state: ConfirmActionState, formData: FormData): Promise<ConfirmActionState> {
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', message: signedOutMessage };

  const result = await deleteCompany(viewer, readText(formData, 'id'));
  if (!result.ok) {
    if (result.error === 'has-applications') {
      return { status: 'error', message: 'This company now has applications, so it can’t be deleted. Refresh the page to see them.' };
    }
    return { status: 'error', message: companyFailureMessages[result.error] };
  }

  revalidatePath('/', 'layout');
  // The company page no longer exists, so confirm on the companies list.
  redirect('/companies?notice=deleted');
}

export type LogoFormState = {
  status: 'idle' | 'error' | 'success';
  fieldError?: string;
  formError?: string;
  message?: string;
};

export async function uploadCompanyLogoAction(_state: LogoFormState, formData: FormData): Promise<LogoFormState> {
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', formError: signedOutMessage };

  const file = readUploadedFile(formData, 'logo');
  const bytes = file ? new Uint8Array(await file.arrayBuffer()) : new Uint8Array();
  const logo = validateLogo(file ? { size: file.size, bytes } : null);
  if (!logo.ok) return { status: 'error', fieldError: logo.error };

  const result = await setCompanyLogo(viewer, readText(formData, 'id'), logo.value, bytes);
  if (!result.ok) {
    return {
      status: 'error',
      formError: result.error === 'not-found' ? companyFailureMessages['not-found'] : 'We couldn’t upload the logo. Please try again.',
    };
  }

  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Logo saved.' };
}

export async function removeCompanyLogoAction(_state: ConfirmActionState, formData: FormData): Promise<ConfirmActionState> {
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', message: signedOutMessage };

  const result = await removeCompanyLogo(viewer, readText(formData, 'id'));
  if (!result.ok) {
    return {
      status: 'error',
      message: result.error === 'not-found' ? companyFailureMessages['not-found'] : 'We couldn’t remove the logo. Please try again.',
    };
  }

  revalidatePath('/', 'layout');
  return { status: 'success', message: 'Logo removed.' };
}
