/** Where the application was found (APPLICATION_DETAILS_PLAN.md D1). Mirrors the database CHECK constraint. */
export const applicationSources = [
  'linkedin', 'indeed', 'mynimo', 'glassdoor', 'jobstreet', 'company_website', 'referral', 'other',
] as const;

export type ApplicationSource = (typeof applicationSources)[number];

export const applicationSourceLabels: Record<ApplicationSource, string> = {
  linkedin: 'LinkedIn',
  indeed: 'Indeed',
  mynimo: 'Mynimo',
  glassdoor: 'Glassdoor',
  jobstreet: 'JobStreet',
  company_website: 'Company website',
  referral: 'Referral',
  other: 'Other',
};

export function isApplicationSource(value: unknown): value is ApplicationSource {
  return typeof value === 'string' && applicationSources.some((source) => source === value);
}

/** Personal priority (D2). Mirrors the database CHECK constraint. */
export const applicationPriorities = ['high', 'medium', 'low'] as const;

export type ApplicationPriority = (typeof applicationPriorities)[number];

export const applicationPriorityLabels: Record<ApplicationPriority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export function isApplicationPriority(value: unknown): value is ApplicationPriority {
  return typeof value === 'string' && applicationPriorities.some((priority) => priority === value);
}
