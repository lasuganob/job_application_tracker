import { hasErrors, readText, requiredText, type FieldErrors } from '@/lib/utils/form-data';
import { startingStatuses, type StartingStatus } from './application-status';

export const COMPANY_NAME_MAX = 200;
export const ROLE_TITLE_MAX = 200;

export type ApplicationDetailsInput = { companyName: string; roleTitle: string };
export type CreateApplicationInput = ApplicationDetailsInput & { status: StartingStatus };

type DetailsField = 'companyName' | 'roleTitle';
type CreateField = DetailsField | 'status';

export type ValidationResult<T, K extends string> =
  | { ok: true; value: T }
  | { ok: false; fieldErrors: FieldErrors<K> };

export function validateApplicationDetails(formData: FormData): ValidationResult<ApplicationDetailsInput, DetailsField> {
  const company = requiredText(readText(formData, 'companyName'), 'a company name', COMPANY_NAME_MAX);
  const role = requiredText(readText(formData, 'roleTitle'), 'a role title', ROLE_TITLE_MAX);
  const fieldErrors: FieldErrors<DetailsField> = { companyName: company.error, roleTitle: role.error };
  if (hasErrors(fieldErrors)) return { ok: false, fieldErrors };
  return { ok: true, value: { companyName: company.value, roleTitle: role.value } };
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
