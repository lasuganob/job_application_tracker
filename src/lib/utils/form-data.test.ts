import { describe, expect, it } from 'vitest';
import { optionalHttpUrl } from './form-data';

const EXAMPLE = 'https://example.com/job';

/** Builds an https URL of exactly `length` characters. */
function urlOfLength(length: number) {
  const prefix = 'https://example.com/';
  return prefix + 'a'.repeat(length - prefix.length);
}

describe('optionalHttpUrl', () => {
  it.each(['https://meet.example.com/abc', 'http://example.com/', 'HTTPS://Example.com/Path'])('accepts %s', (url) => {
    expect(optionalHttpUrl(url, 2048, EXAMPLE).error).toBeUndefined();
  });

  it('trims and normalizes the link', () => {
    expect(optionalHttpUrl('  https://example.com/a b  ', 2048, EXAMPLE)).toEqual({ value: 'https://example.com/a%20b' });
  });

  it.each(['javascript:alert(1)', 'data:text/html,hi', 'ftp://example.com', 'mailto:a@example.com'])('rejects scheme %s', (url) => {
    expect(optionalHttpUrl(url, 2048, EXAMPLE).error).toBe('Enter a link that starts with https:// or http://.');
  });

  it.each(['example.com/jobs', '/jobs/1', 'not a url'])('rejects relative or malformed %s with the example', (url) => {
    expect(optionalHttpUrl(url, 2048, EXAMPLE).error).toBe(`Enter a full link, such as ${EXAMPLE}.`);
  });

  it.each(['', '   '])('treats %j as not provided', (url) => {
    expect(optionalHttpUrl(url, 2048, EXAMPLE)).toEqual({ value: null });
  });

  it('accepts exactly the maximum length and rejects one more', () => {
    expect(optionalHttpUrl(urlOfLength(2048), 2048, EXAMPLE)).toEqual({ value: urlOfLength(2048) });
    expect(optionalHttpUrl(urlOfLength(2049), 2048, EXAMPLE).error).toBe('Use 2048 characters or fewer.');
  });

  it('rejects a link that becomes too long after normalization', () => {
    const url = `https://example.com/${'a'.repeat(2048 - 'https://example.com/'.length - 1)} `;
    // The trailing space is trimmed; an inner space would be encoded as %20 and overflow.
    expect(optionalHttpUrl(url, 2048, EXAMPLE).error).toBeUndefined();
    const inner = `https://example.com/${'a'.repeat(2048 - 'https://example.com/'.length - 1)}`.replace('aa', 'a a');
    expect(inner.length).toBe(2048);
    expect(optionalHttpUrl(inner, 2048, EXAMPLE).error).toBe('Use 2048 characters or fewer.');
  });
});
