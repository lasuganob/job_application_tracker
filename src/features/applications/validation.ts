import { readTagIds } from '@/features/tags/validation';
import { hasErrors, isUuid, optionalHttpUrl, optionalText, readText, requiredText, type FieldErrors } from '@/lib/utils/form-data';
import {
  isApplicationPriority,
  isApplicationSource,
  type ApplicationPriority,
  type ApplicationSource,
} from './application-details';
import { startingStatuses, type StartingStatus } from './application-status';

export const COMPANY_NAME_MAX = 200;
export const ROLE_TITLE_MAX = 200;
export const JOB_URL_MAX = 2048;
export const NOTES_MAX = 5000;

export type ApplicationDetailsInput = {
  companyName: string;
  roleTitle: string;
  source: ApplicationSource | null;
  jobUrl: string | null;
  priority: ApplicationPriority | null;
  notes: string | null;
  resumeId: string | null;
  tagIds?: string[];
};
export type CreateApplicationInput = ApplicationDetailsInput & { status: StartingStatus };

export type DetailsField = keyof ApplicationDetailsInput;
type CreateField = DetailsField | 'status';

export type ValidationResult<T, K extends string> =
  | { ok: true; value: T }
  | { ok: false; fieldErrors: FieldErrors<K> };

/** Blank means "not set"; any other value must be one of the allowed options, never silently dropped. */
function optionalChoice<T extends string>(value: string, isValid: (value: string) => value is T, error: string): { value: T | null; error?: string } {
  if (value === '') return { value: null };
  return isValid(value) ? { value } : { value: null, error };
}

function isResumeId(value: string): value is string {
  return isUuid(value);
}

export function validateApplicationDetails(formData: FormData): ValidationResult<ApplicationDetailsInput, DetailsField> {
  const tagIds = readTagIds(formData);
  if (tagIds === null) return { ok: false, fieldErrors: { tagIds: 'Choose each tag once from the list.' } };
  const company = requiredText(readText(formData, 'companyName'), 'a company name', COMPANY_NAME_MAX);
  const role = requiredText(readText(formData, 'roleTitle'), 'a role title', ROLE_TITLE_MAX);
  const source = optionalChoice(readText(formData, 'source'), isApplicationSource, 'Choose a source from the list.');
  const jobUrl = optionalHttpUrl(readText(formData, 'jobUrl'), JOB_URL_MAX, 'https://example.com/jobs/123');
  const priority = optionalChoice(readText(formData, 'priority'), isApplicationPriority, 'Choose a priority from the list.');
  // optionalText trims only the ends, so line breaks inside the notes are kept.
  const notes = optionalText(readText(formData, 'notes'), NOTES_MAX);
  // Ownership and the deleted-resume rule are enforced by the database (foreign key and trigger).
  const resumeId = optionalChoice(readText(formData, 'resumeId'), isResumeId, 'Choose a resume from the list.');

  const fieldErrors: FieldErrors<DetailsField> = {
    companyName: company.error,
    roleTitle: role.error,
    source: source.error,
    jobUrl: jobUrl.error,
    priority: priority.error,
    notes: notes.error,
    resumeId: resumeId.error,
  };
  if (hasErrors(fieldErrors)) return { ok: false, fieldErrors };
  return {
    ok: true,
    value: {
      tagIds,
      companyName: company.value,
      roleTitle: role.value,
      source: source.value,
      jobUrl: jobUrl.value,
      priority: priority.value,
      notes: notes.value,
      resumeId: resumeId.value,
    },
  };
}

function isStartingStatus(value: string): value is StartingStatus {
  return startingStatuses.some((status) => status === value);
}

export function validateCreateApplication(formData: FormData): ValidationResult<CreateApplicationInput, CreateField> {
  const details = validateApplicationDetails(formData);
  const status = readText(formData, 'status');
  if (!details.ok || !isStartingStatus(status)) {
    return {
      ok: false,
      fieldErrors: {
        ...(details.ok ? {} : details.fieldErrors),
        status: isStartingStatus(status) ? undefined : 'Choose Wishlist or Applied.',
      },
    };
  }
  return { ok: true, value: { ...details.value, status } };
}
