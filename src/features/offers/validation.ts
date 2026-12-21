import { wallTimeToInstant } from '@/lib/utils/dates';
import { hasErrors, optionalText, readText, type FieldErrors } from '@/lib/utils/form-data';

export const compensationPeriods = ['hourly', 'daily', 'weekly', 'monthly', 'annually'] as const;
export type CompensationPeriod = (typeof compensationPeriods)[number];

export const compensationPeriodLabels: Record<CompensationPeriod, string> = {
  hourly: 'Hourly',
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  annually: 'Annually',
};

export function isCompensationPeriod(value: unknown): value is CompensationPeriod {
  return typeof value === 'string' && compensationPeriods.some((period) => period === value);
}

export const OFFER_LIMITS = { benefits: 2000, notes: 5000 } as const;

export type OfferInput = {
  salaryAmount: number | null;
  currency: string | null;
  compensationPeriod: CompensationPeriod | null;
  bonusAmount: number | null;
  benefits: string | null;
  offeredAt: string | null;
  expiresAt: string | null;
  notes: string | null;
};

type OfferField = keyof OfferInput;

// numeric(12,2): up to 10 whole digits and 2 decimals. Thousands separators are allowed.
const amountPattern = /^\d{1,10}(\.\d{1,2})?$/;

export function parseAmount(value: string): { value: number | null; error?: string } {
  const cleaned = value.trim().replace(/,/g, '');
  if (!cleaned) return { value: null };
  if (cleaned.startsWith('-')) return { value: null, error: 'Enter an amount of 0 or more.' };
  if (!amountPattern.test(cleaned)) return { value: null, error: 'Enter a number with up to 2 decimal places, such as 85000 or 1250.50.' };
  return { value: Number(cleaned) };
}

/** ISO 4217 format: three letters, stored uppercase. */
export function parseCurrency(value: string): { value: string | null; error?: string } {
  const cleaned = value.trim().toUpperCase();
  if (!cleaned) return { value: null };
  if (!/^[A-Z]{3}$/.test(cleaned)) return { value: null, error: 'Enter a 3-letter currency code, such as PHP or USD.' };
  return { value: cleaned };
}

function parseOptionalTime(value: string, timeZone: string): { value: string | null; error?: string } {
  const trimmed = value.trim();
  if (!trimmed) return { value: null };
  const instant = wallTimeToInstant(trimmed, timeZone);
  return instant ? { value: instant.toISOString() } : { value: null, error: 'Enter a valid date and time.' };
}

export function validateOffer(
  formData: FormData,
  timeZone: string,
): { ok: true; value: OfferInput } | { ok: false; fieldErrors: FieldErrors<OfferField> } {
  const salary = parseAmount(readText(formData, 'salaryAmount'));
  const bonus = parseAmount(readText(formData, 'bonusAmount'));
  const currency = parseCurrency(readText(formData, 'currency'));
  const periodRaw = readText(formData, 'compensationPeriod');
  const period = periodRaw === '' ? null : isCompensationPeriod(periodRaw) ? periodRaw : undefined;
  const benefits = optionalText(readText(formData, 'benefits'), OFFER_LIMITS.benefits);
  const notes = optionalText(readText(formData, 'notes'), OFFER_LIMITS.notes);
  const offeredAt = parseOptionalTime(readText(formData, 'offeredAt'), timeZone);
  const expiresAt = parseOptionalTime(readText(formData, 'expiresAt'), timeZone);

  const amountWithoutCurrency = (salary.value !== null || bonus.value !== null) && currency.value === null && !currency.error;
  const expiresBeforeOffered = offeredAt.value !== null && expiresAt.value !== null && expiresAt.value < offeredAt.value;

  const fieldErrors: FieldErrors<OfferField> = {
    salaryAmount: salary.error,
    bonusAmount: bonus.error,
    currency: currency.error ?? (amountWithoutCurrency ? 'Enter the currency for the amounts.' : undefined),
    compensationPeriod: period === undefined ? 'Choose a pay period from the list.' : undefined,
    benefits: benefits.error,
    notes: notes.error,
    offeredAt: offeredAt.error,
    expiresAt: expiresAt.error ?? (expiresBeforeOffered ? 'The expiry can’t be before the offer date.' : undefined),
  };
  if (hasErrors(fieldErrors) || period === undefined) return { ok: false, fieldErrors };

  return {
    ok: true,
    value: {
      salaryAmount: salary.value,
      currency: currency.value,
      compensationPeriod: period,
      bonusAmount: bonus.value,
      benefits: benefits.value,
      offeredAt: offeredAt.value,
      expiresAt: expiresAt.value,
      notes: notes.value,
    },
  };
}

/** "PHP 85,000.00" — always shows the stored currency code; never converts. */
export function formatMoney(amount: number, currency: string): string {
  return `${currency} ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)}`;
}
