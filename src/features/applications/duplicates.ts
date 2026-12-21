import { isActiveStatus, type ApplicationStatus } from './application-status';

export const DUPLICATE_LOOKBACK_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Company names: trim, then lowercase (business_logic.md section 4). */
export function normalizeCompany(value: string): string {
  return value.trim().toLowerCase();
}

/** Role titles: trim only; comparison is case-sensitive (business_logic.md section 4). */
export function normalizeRole(value: string): string {
  return value.trim();
}

/** Start of the rolling lookback window: records created at or after this instant are in range. */
export function duplicateWindowStart(now: Date): Date {
  return new Date(now.getTime() - DUPLICATE_LOOKBACK_DAYS * DAY_MS);
}

export type DuplicateCandidate = {
  companyName: string;
  roleTitle: string;
  status: ApplicationStatus;
  createdAt: string;
};

export function isPotentialDuplicate(
  candidate: DuplicateCandidate,
  input: { companyName: string; roleTitle: string },
  now: Date,
): boolean {
  return isActiveStatus(candidate.status)
    && new Date(candidate.createdAt).getTime() >= duplicateWindowStart(now).getTime()
    && normalizeCompany(candidate.companyName) === normalizeCompany(input.companyName)
    && normalizeRole(candidate.roleTitle) === normalizeRole(input.roleTitle);
}
