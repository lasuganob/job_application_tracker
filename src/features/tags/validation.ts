import { isUuid, readText } from '@/lib/utils/form-data';

export const tagColors = {
  blue: 'bg-accent text-accent-foreground',
  green: 'bg-success text-success-foreground',
  amber: 'bg-warning text-warning-foreground',
  slate: 'bg-secondary text-secondary-foreground',
};

export type Tag = { id: string; name: string; color: string; category: string | null };
export type CatalogTag = Tag & { count: number };

export function compareTags(a: Tag, b: Tag) {
  return (a.category ?? 'Custom').localeCompare(b.category ?? 'Custom', 'en') ||
    a.name.localeCompare(b.name, 'en') || a.id.localeCompare(b.id);
}

export function validateTag(data: FormData) {
  const name = readText(data, 'name').trim();
  const color = readText(data, 'color');
  if (!name || Array.from(name).length > 30) return { error: 'Enter a name with 1 to 30 characters.' } as const;
  if (!Object.hasOwn(tagColors, color)) return { error: 'Choose a color from the list.' } as const;
  return { value: { name, color } } as const;
}

// An omitted picker leaves the current selection untouched. An empty picker clears it.
export function readTagIds(data: FormData) {
  const ids = data.getAll('tag');
  if (!data.has('tagsPresent') && !ids.length) return undefined;
  if (!ids.every(isUuid)) return null;
  const normalized = ids.map(id => id.toLowerCase());
  return new Set(normalized).size === ids.length ? normalized : null;
}
