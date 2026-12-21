import { WorkspacePage } from '@/components/layout/workspace-page';
import { ErrorState } from '@/components/ui/states';
import { ReminderSection, type ReminderView } from '@/features/applications/reminder-board';
import { canTransition } from '@/features/applications/transitions';
import { FOLLOW_UP_AFTER_DAYS, STALE_AFTER_DAYS } from '@/features/applications/reminders';
import { formatDate, timeZoneLabel } from '@/lib/utils/dates';
import { getViewerProfile, requireViewer } from '@/services/current-user';
import { loadFollowUpsDue, loadStaleApplications, type ReminderItem } from '@/services/reminder-service';

function overdue(item: ReminderItem, threshold: number) {
  return item.daysOverdue === 0
    ? `Due today (day ${threshold})`
    : `${item.daysOverdue} ${item.daysOverdue === 1 ? 'day' : 'days'} overdue`;
}

export default async function FollowUpsPage() {
  const viewer = await requireViewer();
  const profile = await getViewerProfile();
  const tz = profile.timezone;
  const now = new Date();
  const [followUps, stale] = await Promise.all([
    loadFollowUpsDue(viewer, tz, now),
    loadStaleApplications(viewer, tz, now),
  ]);

  const toViews = (items: ReminderItem[], threshold: number, sinceText: string): ReminderView[] => items.map((item) => ({
    id: item.id,
    companyName: item.companyName,
    roleTitle: item.roleTitle,
    status: item.status,
    sinceLabel: `${sinceText} ${formatDate(item.since, tz)} (${item.daysSince} days ago)`,
    overdueLabel: overdue(item, threshold),
    canMarkGhosted: canTransition(item.status, 'ghosted'),
  }));

  return (
    <WorkspacePage
      description={`Reminders only — nothing changes status unless you choose to. Days are counted in ${timeZoneLabel(tz)}.`}
      title="Follow-ups"
    >
      <div className="grid gap-5">
        {followUps.ok ? (
          <ReminderSection
            description={`Applied ${FOLLOW_UP_AFTER_DAYS}+ days ago with no employer response logged. Logging your own follow-up doesn’t clear this; an employer response does.`}
            items={toViews(followUps.data.items, FOLLOW_UP_AFTER_DAYS, 'Applied')}
            kind="follow-up"
            title="Follow-up due"
          />
        ) : <ErrorState title="Follow-ups could not be loaded" />}
        {followUps.ok && followUps.data.truncated ? <p className="m-0 text-sm text-muted-foreground">Showing reminders for your oldest 500 applied applications.</p> : null}

        {stale.ok ? (
          <ReminderSection
            description={`Applied or in interview with no activity for ${STALE_AFTER_DAYS}+ days. This is a suggestion; you decide whether to mark it as ghosted.`}
            items={toViews(stale.data.items, STALE_AFTER_DAYS, 'Last activity')}
            kind="stale"
            title={`No activity in ${STALE_AFTER_DAYS}+ days`}
          />
        ) : <ErrorState title="Stale applications could not be loaded" />}
        {stale.ok && stale.data.truncated ? <p className="m-0 text-sm text-muted-foreground">Showing the 500 applications that have been quiet the longest.</p> : null}
      </div>
    </WorkspacePage>
  );
}
