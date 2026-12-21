import { describe, expect, it } from 'vitest';
import { formatMoney, parseAmount, parseCurrency, validateOffer } from './validation';

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe('parseAmount', () => {
  it.each([['0', 0], ['85000', 85000], ['1,250.50', 1250.5], ['9999999999.99', 9999999999.99]])('accepts %s', (input, expected) => {
    expect(parseAmount(input)).toEqual({ value: expected });
  });

  it.each(['-1', '1.234', '12345678901', 'abc', '1e5', '١٢'])('rejects %s', (input) => {
    expect(parseAmount(input).error).toBeTruthy();
  });

  it('treats blank as not provided, not zero', () => {
    expect(parseAmount('  ')).toEqual({ value: null });
  });
});

describe('parseCurrency', () => {
  it('uppercases valid codes', () => {
    expect(parseCurrency(' php ')).toEqual({ value: 'PHP' });
  });

  it.each(['US', 'USDT', '12A', 'U$D'])('rejects %s', (input) => {
    expect(parseCurrency(input).error).toBeTruthy();
  });
});

describe('validateOffer', () => {
  it('accepts an empty offer', () => {
    expect(validateOffer(form({}), 'UTC').ok).toBe(true);
  });

  it('requires a currency when an amount is given', () => {
    const result = validateOffer(form({ salaryAmount: '1000' }), 'UTC');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.currency).toBeTruthy();
  });

  it.each(['hourly', 'daily', 'weekly', 'monthly', 'annually'])('accepts period %s', (compensationPeriod) => {
    expect(validateOffer(form({ compensationPeriod }), 'UTC').ok).toBe(true);
  });

  it('rejects an unknown period', () => {
    expect(validateOffer(form({ compensationPeriod: 'yearly' }), 'UTC').ok).toBe(false);
  });

  it('rejects an expiry before the offer date and allows equal times', () => {
    expect(validateOffer(form({ offeredAt: '2026-12-20T10:00', expiresAt: '2026-12-19T10:00' }), 'UTC').ok).toBe(false);
    expect(validateOffer(form({ offeredAt: '2026-12-20T10:00', expiresAt: '2026-12-20T10:00' }), 'UTC').ok).toBe(true);
  });
});

describe('formatMoney', () => {
  it('shows the currency code explicitly', () => {
    expect(formatMoney(85000, 'PHP')).toBe('PHP 85,000.00');
  });
});
