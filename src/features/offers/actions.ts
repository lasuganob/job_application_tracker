'use server';

import { revalidatePath } from 'next/cache';
import { failureMessages, signedOutMessage } from '@/features/applications/messages';
import { readText } from '@/lib/utils/form-data';
import { getActionViewer, loadProfile } from '@/services/current-user';
import { createOffer, updateOffer } from '@/services/offer-service';
import { validateOffer } from './validation';

export type OfferFormState = {
  status: 'idle' | 'error' | 'success';
  values?: Record<string, string>;
  fieldErrors?: Partial<Record<string, string>>;
  formError?: string;
  message?: string;
  successId?: number;
};

const fields = ['salaryAmount', 'currency', 'compensationPeriod', 'bonusAmount', 'benefits', 'offeredAt', 'expiresAt', 'notes'] as const;

export async function saveOfferAction(_state: OfferFormState, formData: FormData): Promise<OfferFormState> {
  const values = Object.fromEntries(fields.map((field) => [field, readText(formData, field)]));
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', values, formError: signedOutMessage };

  const profile = await loadProfile(viewer);
  if (profile.loadFailed) return { status: 'error', values, formError: 'Your timezone couldn’t be loaded, so dates can’t be saved. Please try again.' };

  const input = validateOffer(formData, profile.timezone);
  if (!input.ok) return { status: 'error', values, fieldErrors: input.fieldErrors };

  const offerId = readText(formData, 'offerId');
  const result = offerId
    ? await updateOffer(viewer, offerId, input.value)
    : await createOffer(viewer, readText(formData, 'applicationId'), input.value);
  if (!result.ok) return { status: 'error', values, formError: failureMessages[result.error] };

  revalidatePath('/', 'layout');
  return { status: 'success', message: offerId ? 'Offer updated.' : 'Offer recorded.', successId: Date.now() };
}
