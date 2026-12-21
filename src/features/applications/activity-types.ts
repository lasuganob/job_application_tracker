export const activityTypes = [
  'application_submitted',
  'employer_response',
  'follow_up_sent',
  'interview_scheduled',
  'interview_completed',
  'status_changed',
  'note',
] as const;

export type ActivityType = (typeof activityTypes)[number];

/** Types a user may log by hand (business_logic.md section 5). The rest are system-generated. */
export const manualActivityTypes = ['employer_response', 'follow_up_sent', 'note'] as const satisfies readonly ActivityType[];
export type ManualActivityType = (typeof manualActivityTypes)[number];

export const activityTypeLabels: Record<ActivityType, string> = {
  application_submitted: 'Application submitted',
  employer_response: 'Employer response',
  follow_up_sent: 'Follow-up sent',
  interview_scheduled: 'Interview scheduled',
  interview_completed: 'Interview completed',
  status_changed: 'Status changed',
  note: 'Note',
};

export function isActivityType(value: unknown): value is ActivityType {
  return typeof value === 'string' && activityTypes.some((type) => type === value);
}

export function isManualActivityType(value: unknown): value is ManualActivityType {
  return typeof value === 'string' && manualActivityTypes.some((type) => type === value);
}
