import { COMPANY_NAME_MAX } from '@/features/applications/validation';
import { validateImage, type ValidImage } from '@/lib/utils/file-upload';
import { hasErrors, optionalHttpUrl, optionalText, readText, requiredText, type FieldErrors } from '@/lib/utils/form-data';

export { COMPANY_NAME_MAX };
export const COMPANY_URL_MAX = 2048;
export const INDUSTRY_MAX = 100;
export const LOCATION_MAX = 200;
export const SUMMARY_MAX = 5000;

export type CompanyInput = {
  name: string;
  websiteUrl: string | null;
  linkedinUrl: string | null;
  industry: string | null;
  location: string | null;
  summary: string | null;
};

export type CompanyField = keyof CompanyInput;

export function validateCompany(formData: FormData): { ok: true; value: CompanyInput } | { ok: false; fieldErrors: FieldErrors<CompanyField> } {
  const name = requiredText(readText(formData, 'name'), 'a company name', COMPANY_NAME_MAX);
  const websiteUrl = optionalHttpUrl(readText(formData, 'websiteUrl'), COMPANY_URL_MAX, 'https://example.com');
  const linkedinUrl = optionalHttpUrl(readText(formData, 'linkedinUrl'), COMPANY_URL_MAX, 'https://www.linkedin.com/company/example');
  const industry = optionalText(readText(formData, 'industry'), INDUSTRY_MAX);
  const location = optionalText(readText(formData, 'location'), LOCATION_MAX);
  const summary = optionalText(readText(formData, 'summary'), SUMMARY_MAX);

  const fieldErrors: FieldErrors<CompanyField> = {
    name: name.error,
    websiteUrl: websiteUrl.error,
    linkedinUrl: linkedinUrl.error,
    industry: industry.error,
    location: location.error,
    summary: summary.error,
  };
  if (hasErrors(fieldErrors)) return { ok: false, fieldErrors };
  return {
    ok: true,
    value: {
      name: name.value,
      websiteUrl: websiteUrl.value,
      linkedinUrl: linkedinUrl.value,
      industry: industry.value,
      location: location.value,
      summary: summary.value,
    },
  };
}

/** 1 MB, matching the company-logos Storage bucket limit (D13). */
export const LOGO_MAX_BYTES = 1024 * 1024;

export type ValidLogo = ValidImage;

/** PNG, JPEG, or WebP up to 1 MB, decided by the file content (D13). SVG is rejected. */
export function validateLogo(file: { size: number; bytes: Uint8Array } | null): { ok: true; value: ValidLogo } | { ok: false; error: string } {
  return validateImage(file, LOGO_MAX_BYTES, 'Choose an image that is 1 MB or smaller.');
}
