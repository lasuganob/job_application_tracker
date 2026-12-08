import { applicationStatusLabels, type ApplicationStatus } from './application-status';

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return <span className={`status-badge status-${status}`}>{applicationStatusLabels[status]}</span>;
}
