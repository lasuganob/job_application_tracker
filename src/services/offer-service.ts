import { isCompensationPeriod, type OfferInput } from '@/features/offers/validation';
import { isUuid } from '@/lib/utils/form-data';
import type { ServiceResult } from './application-service';
import type { Viewer } from './current-user';
import { logServiceFailure } from './service-log';

const logFailure = (operation: string, error: unknown) => logServiceFailure('offer-service', operation, error);

export type Offer = OfferInput & { id: string; applicationId: string; decisionAt: string | null; createdAt: string };

const offerColumns = 'id, application_id, salary_amount, currency, compensation_period, bonus_amount, benefits, offered_at, expires_at, decision_at, notes, created_at';

type OfferRow = {
  id: string;
  application_id: string;
  salary_amount: number | null;
  currency: string | null;
  compensation_period: string | null;
  bonus_amount: number | null;
  benefits: string | null;
  offered_at: string | null;
  expires_at: string | null;
  decision_at: string | null;
  notes: string | null;
  created_at: string;
};

function toOffer(row: OfferRow): Offer | null {
  const period = row.compensation_period;
  if (period !== null && !isCompensationPeriod(period)) return null;
  return {
    id: row.id,
    applicationId: row.application_id,
    salaryAmount: row.salary_amount === null ? null : Number(row.salary_amount),
    currency: row.currency?.trim() || null,
    compensationPeriod: period,
    bonusAmount: row.bonus_amount === null ? null : Number(row.bonus_amount),
    benefits: row.benefits,
    offeredAt: row.offered_at,
    expiresAt: row.expires_at,
    decisionAt: row.decision_at,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

function toRow(input: OfferInput) {
  return {
    salary_amount: input.salaryAmount,
    currency: input.currency,
    compensation_period: input.compensationPeriod,
    bonus_amount: input.bonusAmount,
    benefits: input.benefits,
    offered_at: input.offeredAt,
    expires_at: input.expiresAt,
    notes: input.notes,
  };
}

/** Newest first. Bounded. */
export async function listOffers(viewer: Viewer, applicationId: string): Promise<ServiceResult<Offer[]>> {
  if (!isUuid(applicationId)) return { ok: false, error: 'not-found' };
  try {
    const { data, error } = await viewer.supabase
      .from('offers')
      .select(offerColumns)
      .eq('user_id', viewer.userId)
      .eq('application_id', applicationId)
      .order('created_at', { ascending: false })
      .limit(20);
    if (error || !data) {
      logFailure('listOffers', error);
      return { ok: false, error: 'failed' };
    }
    const offers = data.map(toOffer);
    if (offers.some((offer) => offer === null)) return { ok: false, error: 'failed' };
    return { ok: true, data: offers.filter((offer): offer is Offer => offer !== null) };
  } catch (error) {
    logFailure('listOffers', error);
    return { ok: false, error: 'failed' };
  }
}

/** Records an offer. Does not change the application's status. */
export async function createOffer(viewer: Viewer, applicationId: string, input: OfferInput): Promise<ServiceResult<{ id: string }>> {
  if (!isUuid(applicationId)) return { ok: false, error: 'not-found' };
  try {
    const parent = await viewer.supabase.from('applications').select('id')
      .eq('user_id', viewer.userId).eq('id', applicationId).maybeSingle();
    if (parent.error) {
      logFailure('createOffer.parent', parent.error);
      return { ok: false, error: 'failed' };
    }
    if (!parent.data) return { ok: false, error: 'not-found' };

    const { data, error } = await viewer.supabase
      .from('offers')
      .insert({ ...toRow(input), application_id: applicationId, user_id: viewer.userId })
      .select('id')
      .single();
    if (error || !data) {
      logFailure('createOffer', error);
      return { ok: false, error: 'failed' };
    }
    return { ok: true, data: { id: data.id } };
  } catch (error) {
    logFailure('createOffer', error);
    return { ok: false, error: 'failed' };
  }
}

/** Updates offer details. Ownership, parent, and decision_at are never changed here. */
export async function updateOffer(viewer: Viewer, offerId: string, input: OfferInput): Promise<ServiceResult<{ id: string }>> {
  if (!isUuid(offerId)) return { ok: false, error: 'not-found' };
  try {
    const { data, error } = await viewer.supabase
      .from('offers')
      .update(toRow(input))
      .eq('user_id', viewer.userId)
      .eq('id', offerId)
      .select('id')
      .maybeSingle();
    if (error) {
      logFailure('updateOffer', error);
      return { ok: false, error: 'failed' };
    }
    if (!data) return { ok: false, error: 'not-found' };
    return { ok: true, data: { id: data.id } };
  } catch (error) {
    logFailure('updateOffer', error);
    return { ok: false, error: 'failed' };
  }
}

export type PendingOffer = {
  applicationId: string;
  companyName: string;
  roleTitle: string;
  expiresAt: string | null;
};

/** Applications in `offer` status with the expiry of their latest offer, soonest expiry first. */
export async function listOffersAwaitingDecision(viewer: Viewer, limit = 10): Promise<ServiceResult<{ rows: PendingOffer[]; total: number }>> {
  try {
    const { data, error, count } = await viewer.supabase
      .from('applications')
      .select('id, company_name, role_title, offers!offers_application_owner_fkey(expires_at, created_at)', { count: 'exact' })
      .eq('user_id', viewer.userId)
      .eq('status', 'offer')
      .order('created_at', { ascending: true, referencedTable: 'offers' })
      .order('last_activity_at', { ascending: false })
      .limit(limit);
    if (error || !data || count === null) {
      logFailure('listOffersAwaitingDecision', error);
      return { ok: false, error: 'failed' };
    }
    const rows = data.map((row) => ({
      applicationId: row.id,
      companyName: row.company_name,
      roleTitle: row.role_title,
      expiresAt: row.offers.at(-1)?.expires_at ?? null,
    }));
    rows.sort((a, b) => (a.expiresAt ?? '9999').localeCompare(b.expiresAt ?? '9999'));
    return { ok: true, data: { rows, total: count } };
  } catch (error) {
    logFailure('listOffersAwaitingDecision', error);
    return { ok: false, error: 'failed' };
  }
}
