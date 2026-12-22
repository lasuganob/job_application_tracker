import { applicationPriorityLabels, type ApplicationPriority } from './application-details';

// Existing token pairs only (each meets AA in both themes); the text always names the priority.
const priorityClasses: Record<ApplicationPriority, string> = {
  high: 'bg-warning text-warning-foreground',
  medium: 'bg-secondary text-secondary-foreground',
  low: 'bg-muted text-muted-foreground',
};

export function PriorityBadge({ priority }: { priority: ApplicationPriority }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap px-2 py-0.5 text-xs font-semibold ${priorityClasses[priority]}`}>
      {applicationPriorityLabels[priority]} priority
    </span>
  );
}
