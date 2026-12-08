import Link from 'next/link';
import { redirect } from 'next/navigation';
import { applicationStatuses } from '@/features/applications/application-status';
import { StatusBadge } from '@/features/applications/status-badge';
import { loadDashboardData } from '@/services/dashboard-service';
import { createClient } from '@/lib/supabase/server';

function formatDate(value: string, timezone: string) {
  const date = new Date(value);
  try {
    return new Intl.DateTimeFormat('en', {
      dateStyle: 'medium',
      timeZone: timezone,
    }).format(date);
  } catch {
    return `${new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(date)} (UTC)`;
  }
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ authError?: string }> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect('/sign-in');

  const result = await loadDashboardData(supabase, user.id);
  if (result.error) {
    return (
      <main className="page-wrap dashboard-main">
        <div className="page-heading">
          <p className="eyebrow">Your job search</p>
          <h1>Overview</h1>
        </div>
        <section aria-labelledby="load-error-title" className="surface state-card">
          <h2 id="load-error-title">We couldn’t load your dashboard</h2>
          <p>Your application data is temporarily unavailable. Please try again.</p>
          <Link className="primary-button inline-button" href="/">Retry</Link>
        </section>
      </main>
    );
  }

  const { counts, recentApplications, timezone } = result.data;
  const activeCount = counts.wishlist + counts.applied + counts.interview + counts.offer;
  const totalCount = applicationStatuses.reduce((sum, status) => sum + counts[status], 0);
  const firstName = user.email?.split('@')[0] ?? 'there';

  return (
    <main className="page-wrap dashboard-main">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Your job search</p>
          <h1>Good to see you, {firstName}</h1>
          <p className="page-subtitle">A clear view of the opportunities you’re tracking.</p>
        </div>
      </div>
      {params.authError === 'signout' ? (
        <p className="form-message form-error" role="alert">We couldn’t sign you out. You’re still signed in; please try again.</p>
      ) : null}

      <section aria-label="Application summary" className="summary-grid">
        <article className="surface metric-card metric-primary">
          <span className="metric-label">Active applications</span>
          <strong className="metric-value">{activeCount}</strong>
          <span className="metric-note">Wishlist, applied, interview, and offer</span>
        </article>
        <article className="surface metric-card">
          <span className="metric-label">All tracked records</span>
          <strong className="metric-value">{totalCount}</strong>
          <span className="metric-note">Includes completed and archived records</span>
        </article>
        <article className="surface status-summary">
          <h2>By status</h2>
          <ul>
            {applicationStatuses.map((status) => (
              <li key={status}>
                <StatusBadge status={status} />
                <span aria-label={`${counts[status]} applications`} className="status-count">{counts[status]}</span>
              </li>
            ))}
          </ul>
        </article>
      </section>

      <section aria-labelledby="recent-applications-title" className="surface recent-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Latest updates</p>
            <h2 id="recent-applications-title">Recent applications</h2>
          </div>
        </div>
        {recentApplications.length === 0 ? (
          <div className="empty-state">
            <div aria-hidden="true" className="empty-mark">＋</div>
            <h3>Your list is ready when you are</h3>
            <p>Applications you track will appear here. You can start with a role you’re considering or one you’ve already applied for.</p>
          </div>
        ) : (
          <ul className="application-list">
            {recentApplications.map((application) => (
              <li className="application-row" key={application.id}>
                <div className="application-copy">
                  <h3>{application.roleTitle}</h3>
                  <p>{application.companyName}</p>
                </div>
                <div className="application-meta">
                  <StatusBadge status={application.status} />
                  <time dateTime={application.createdAt}>
                    Added {formatDate(application.createdAt, timezone)}
                  </time>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
