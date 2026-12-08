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
