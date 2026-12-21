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

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && uuidPattern.test(value);
}
