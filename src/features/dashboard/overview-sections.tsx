import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { applicationStatuses } from '@/features/applications/application-status';
import { StatusBadge } from '@/features/applications/status-badge';
import { formatDate, formatDateTime, timeZoneLabel } from '@/lib/utils/dates';
import { getViewerProfile, requireViewer } from '@/services/current-user';
import { loadRecentApplications, loadStatusCounts } from '@/services/dashboard-service';
import { listUpcomingInterviews } from '@/services/interview-service';
import { listOffersAwaitingDecision } from '@/services/offer-service';
import { loadFollowUpsDue, loadStaleApplications } from '@/services/reminder-service';

export async function StatusOverviewSection() {
  const viewer = await requireViewer();
  const result = await loadStatusCounts(viewer.supabase, viewer.userId);
  if (!result.ok) return <ErrorState title="Application counts could not be loaded" />;
  const { counts, active, total } = result.data;

  return (
    <section aria-label="Application summary" className="summary-grid">
      <article className="surface metric-card metric-primary">
        <span className="metric-label">Active applications</span>
        <strong className="metric-value">{active}</strong>
        <span className="metric-note">Wishlist, applied, interview, and offer</span>
      </article>
      <article className="surface metric-card">
        <span className="metric-label">All tracked records</span>
        <strong className="metric-value">{total}</strong>
        <span className="metric-note">Includes completed and archived records</span>
      </article>
      <article className="surface status-summary">
        <h2>By status</h2>
        <ul>
          {applicationStatuses.map((status) => (
            <li key={status}>
              <StatusBadge status={status} />
              <span className="status-count">
                {counts[status]}<span className="sr-only"> applications</span>
              </span>
            </li>
          ))}
        </ul>
      </article>
    </section>
  );
}

export function StatusOverviewSkeleton() {
  return (
    <div aria-hidden="true" className="summary-grid">
      <div className="surface metric-card"><Skeleton className="skeleton-short" /><Skeleton className="skeleton-number" /></div>
      <div className="surface metric-card"><Skeleton className="skeleton-short" /><Skeleton className="skeleton-number" /></div>
      <div className="surface status-summary"><Skeleton className="skeleton-short" /><Skeleton className="skeleton-lines" /></div>
    </div>
  );
}

export async function RecentApplicationsSection() {
  const viewer = await requireViewer();
  const [result, profile] = await Promise.all([
    loadRecentApplications(viewer.supabase, viewer.userId),
    getViewerProfile(),
  ]);

  return (
    <section aria-labelledby="recent-applications-title" className="surface recent-card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Latest updates</p>
          <h2 id="recent-applications-title">Recent applications</h2>
        </div>
        {result.ok && result.data.length > 0 ? <Link className="text-sm font-semibold text-primary" href="/applications">View all</Link> : null}
      </div>
      {!result.ok ? (
        <p className="form-message form-error mt-4" role="alert">Recent applications could not be loaded. Please refresh the page.</p>
      ) : result.data.length === 0 ? (
        <EmptyState
          action={<ButtonLink icon="add" href="/applications/new" variant="primary">Add application</ButtonLink>}
          description="Applications you track will appear here. Start with a role you’re considering or one you’ve already applied for."
          title="Your list is ready when you are"
        />
      ) : (
        <ul className="application-list">
          {result.data.map((application) => (
            <li className="application-row" key={application.id}>
              <div className="application-copy">
                <h3><Link className="hover:underline" href={`/applications/${application.id}`}>{application.roleTitle}</Link></h3>
                <p>{application.companyName}</p>
              </div>
              <div className="application-meta">
                <StatusBadge status={application.status} />
                <time dateTime={application.createdAt}>Added {formatDate(application.createdAt, profile.timezone)}</time>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export async function AttentionSection() {
  const viewer = await requireViewer();
  const profile = await getViewerProfile();
  const now = new Date();
  const [followUps, stale] = await Promise.all([
    loadFollowUpsDue(viewer, profile.timezone, now),
    loadStaleApplications(viewer, profile.timezone, now),
  ]);

  const metric = (label: string, note: string, result: typeof followUps) => (
    <article className="surface metric-card">
      <span className="metric-label">{label}</span>
      {result.ok
        ? <strong className="metric-value">{result.data.items.length}{result.data.truncated ? '+' : ''}</strong>
        : <span className="mt-2 text-sm text-destructive-foreground" role="alert">Couldn’t load this count.</span>}
      <span className="metric-note">{note}</span>
    </article>
  );

  return (
    <section aria-labelledby="attention-heading" className="grid gap-3">
      <div className="section-heading">
        <h2 className="m-0 text-xl" id="attention-heading">Needs attention</h2>
        <Link className="text-sm font-semibold text-primary" href="/follow-ups">Open follow-ups</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {metric('Follow-ups due', 'Applied 7+ days ago, no employer response', followUps)}
        {metric('No activity in 21+ days', 'Applied or interview, quiet for 21+ days', stale)}
      </div>
    </section>
  );
}

export async function UpcomingInterviewsSection() {
  const viewer = await requireViewer();
  const [result, profile] = await Promise.all([listUpcomingInterviews(viewer, new Date(), 5), getViewerProfile()]);

  return (
    <section aria-labelledby="upcoming-heading" className="surface recent-card">
      <h2 id="upcoming-heading">Upcoming interviews</h2>
      <p className="m-0 text-sm text-muted-foreground">Next 5 scheduled interviews. Times in {timeZoneLabel(profile.timezone)}.</p>
      {!result.ok ? (
        <p className="form-message form-error mt-4" role="alert">Upcoming interviews could not be loaded. Please refresh the page.</p>
      ) : result.data.length === 0 ? (
        <p className="mt-4 mb-0 text-muted-foreground">No upcoming interviews scheduled.</p>
      ) : (
        <ul className="application-list">
          {result.data.map((interview) => (
            <li className="application-row" key={interview.id}>
              <div className="application-copy">
                <h3><Link className="hover:underline" href={`/applications/${interview.applicationId}`}>{interview.roleTitle}</Link></h3>
                <p>{interview.companyName} · {interview.interviewType ?? 'Interview'}</p>
              </div>
              <div className="application-meta">
                <time dateTime={interview.scheduledAt}>{formatDateTime(interview.scheduledAt, profile.timezone)}</time>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export async function PendingOffersSection() {
  const viewer = await requireViewer();
  const [result, profile] = await Promise.all([listOffersAwaitingDecision(viewer, 10), getViewerProfile()]);

  return (
    <section aria-labelledby="pending-offers-heading" className="surface recent-card">
      <h2 id="pending-offers-heading">Offers awaiting your decision</h2>
      <p className="m-0 text-sm text-muted-foreground">Applications with status Offer, soonest expiry first. Times in {timeZoneLabel(profile.timezone)}.</p>
      {!result.ok ? (
        <p className="form-message form-error mt-4" role="alert">Offers could not be loaded. Please refresh the page.</p>
      ) : result.data.rows.length === 0 ? (
        <p className="mt-4 mb-0 text-muted-foreground">No offers are waiting for a decision.</p>
      ) : (
        <>
          <ul className="application-list">
            {result.data.rows.map((offer) => (
              <li className="application-row" key={offer.applicationId}>
                <div className="application-copy">
                  <h3><Link className="hover:underline" href={`/applications/${offer.applicationId}`}>{offer.roleTitle}</Link></h3>
                  <p>{offer.companyName}</p>
                </div>
                <div className="application-meta">
                  <span className="text-sm">{offer.expiresAt ? `Expires ${formatDateTime(offer.expiresAt, profile.timezone)}` : 'No expiry recorded'}</span>
                </div>
              </li>
            ))}
          </ul>
          {result.data.total > result.data.rows.length ? (
            <p className="mb-0 text-sm text-muted-foreground">Showing {result.data.rows.length} of {result.data.total}. <Link className="text-primary underline" href="/applications?status=offer">See all</Link></p>
          ) : null}
        </>
      )}
    </section>
  );
}
