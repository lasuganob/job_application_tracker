/** Reads a single text value from FormData; files and missing values become ''. */
export function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === 'string' ? value : '';
}

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}

/** Validates a required, trimmed, non-blank string with a maximum length. */
export function requiredText(value: string, label: string, maxLength: number): { value: string; error?: string } {
  const trimmed = value.trim();
  if (!trimmed) return { value: trimmed, error: `Enter ${label}.` };
  if (trimmed.length > maxLength) return { value: trimmed, error: `Use ${maxLength} characters or fewer.` };
  return { value: trimmed };
}

/** Validates an optional trimmed string; blank becomes null. */
export function optionalText(value: string, maxLength: number): { value: string | null; error?: string } {
  const trimmed = value.trim();
  if (!trimmed) return { value: null };
  if (trimmed.length > maxLength) return { value: trimmed, error: `Use ${maxLength} characters or fewer.` };
  return { value: trimmed };
}

/**
 * Validates an optional absolute http(s) URL; blank becomes null. Other schemes (javascript:, data:,
 * ftp:) and relative paths are rejected so a stored link can never run script when clicked.
 * `example` is shown in the error for input that is not a URL at all.
 */
export function optionalHttpUrl(value: string, maxLength: number, example: string): { value: string | null; error?: string } {
  const trimmed = value.trim();
  if (!trimmed) return { value: null };
  if (trimmed.length > maxLength) return { value: trimmed, error: `Use ${maxLength} characters or fewer.` };
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return { value: trimmed, error: 'Enter a link that starts with https:// or http://.' };
    const normalized = url.toString();
    // Normalizing can percent-encode characters and make the link longer than the stored limit.
    if (normalized.length > maxLength) return { value: trimmed, error: `Use ${maxLength} characters or fewer.` };
    return { value: normalized };
  } catch {
    return { value: trimmed, error: `Enter a full link, such as ${example}.` };
  }
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && uuidPattern.test(value);
}
