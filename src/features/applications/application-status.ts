export const applicationStatuses = [
  'wishlist', 'applied', 'interview', 'offer', 'accepted', 'declined', 'rejected', 'ghosted', 'archived',
] as const;

export type ApplicationStatus = (typeof applicationStatuses)[number];

export const applicationStatusLabels: Record<ApplicationStatus, string> = {
  wishlist: 'Wishlist',
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  accepted: 'Accepted',
  declined: 'Declined',
  rejected: 'Rejected',
  ghosted: 'Ghosted',
  archived: 'Archived',
};

/** Statuses that count as active for the duplicate guard and the dashboard's Active total. */
export const activeStatuses = ['wishlist', 'applied', 'interview', 'offer'] as const satisfies readonly ApplicationStatus[];

/** Statuses a new application may start in (business_logic.md section 1). */
export const startingStatuses = ['wishlist', 'applied'] as const satisfies readonly ApplicationStatus[];
export type StartingStatus = (typeof startingStatuses)[number];

export function isApplicationStatus(value: unknown): value is ApplicationStatus {
  return typeof value === 'string' && applicationStatuses.some((status) => status === value);
}

export function isActiveStatus(status: ApplicationStatus): boolean {
  return activeStatuses.some((active) => active === status);
}

/** Builds a record with one entry per status, without type assertions. */
export function mapStatuses<T>(fn: (status: ApplicationStatus) => T): Record<ApplicationStatus, T> {
  return {
    wishlist: fn('wishlist'),
    applied: fn('applied'),
    interview: fn('interview'),
    offer: fn('offer'),
    accepted: fn('accepted'),
    declined: fn('declined'),
    rejected: fn('rejected'),
    ghosted: fn('ghosted'),
    archived: fn('archived'),
  };
}
