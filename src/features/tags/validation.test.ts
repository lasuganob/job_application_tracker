import { describe, expect, it } from 'vitest';
import { compareTags, readTagIds, validateTag } from './validation';
import { validateApplicationDetails } from '../applications/validation';

function form(name: string, color = 'green') {
  const data = new FormData();
  data.set('name', name);
  data.set('color', color);
  return data;
}

describe('custom tags', () => {
  it.each(['', '   ', 'a'.repeat(31)])('rejects invalid name %j', name => {
    expect(validateTag(form(name)).error).toBeDefined();
  });
  it.each(['a', 'a'.repeat(30), '🌐'.repeat(30)])('accepts trimmed names at the boundaries', name => {
    expect(validateTag(form('  ' + name + ' ')).value).toEqual({ name, color: 'green' });
  });
  it.each(['', 'purple', 'constructor'])('rejects an unknown color %s', color => {
    expect(validateTag(form('Valid', color)).error).toBeDefined();
  });
  it('sorts badges by group and then name', () => {
    const base = { id: '1', color: 'green', category: 'Work' };
    const tags = [{ ...base, name: 'On-site' }, { ...base, name: 'Hybrid' }, { ...base, name: 'Urgent', category: null }];
    expect(tags.sort(compareTags).map(tag => tag.name)).toEqual(['Urgent', 'Hybrid', 'On-site']);
  });
});

describe('application assignments', () => {
  const id = 'aaaa0000-0000-4000-8000-000000000001';
  it('distinguishes omitted, cleared and selected tags', () => {
    const data = new FormData();
    expect(readTagIds(data)).toBeUndefined();
    data.set('tagsPresent', 'yes');
    expect(readTagIds(data)).toEqual([]);
    data.append('tag', id);
    expect(readTagIds(data)).toEqual([id]);
  });
  it.each(['invalid', id, id.toUpperCase()])('rejects invalid or repeated assignments %s', value => {
    const data = new FormData();
    data.set('companyName', 'Acme');
    data.set('roleTitle', 'Developer');
    data.append('tag', id);
    data.append('tag', value);
    expect(validateApplicationDetails(data).ok).toBe(false);
  });
});
