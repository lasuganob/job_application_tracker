import { Suspense } from 'react';
import { WorkspacePage } from '@/components/layout/workspace-page';
import { ButtonLink } from '@/components/ui/button';
import { SectionSkeleton } from '@/components/ui/skeleton';
import {
  AttentionSection,
  PendingOffersSection,
  RecentApplicationsSection,
  StatusOverviewSection,
  StatusOverviewSkeleton,
  UpcomingInterviewsSection,
} from '@/features/dashboard/overview-sections';
import { getViewerProfile, requireViewer } from '@/services/current-user';

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ authError?: string; notice?: string }>;
}) {
  const { authError, notice } = await searchParams;
  const viewer = await requireViewer();
  const profile = await getViewerProfile();
  const name = profile.fullName?.split(/\s+/)[0] ?? viewer.email.split('@')[0];

  return (
    <WorkspacePage
      actions={<ButtonLink icon="add" href="/applications/new" variant="primary">Add application</ButtonLink>}
      description="A clear view of the opportunities you’re tracking."
      eyebrow="Your job search"
      title={`Good to see you, ${name}`}
    >
      {notice === 'password-reset' ? <p className="form-message form-success" role="status">Your password has been changed.</p> : null}
      {authError === 'signout' && (
        <p className="form-message form-error" role="alert">
          We couldn’t sign you out. You’re still signed in; please try again.
        </p>
      )}
      <div className="grid gap-5">
        <Suspense fallback={<div aria-busy="true"><p className="sr-only" role="status">Loading application counts…</p><StatusOverviewSkeleton /></div>}>
          <StatusOverviewSection />
        </Suspense>
        <Suspense fallback={<SectionSkeleton label="Loading reminders…" />}>
          <AttentionSection />
        </Suspense>
        <div className="grid gap-5 lg:grid-cols-2">
          <Suspense fallback={<SectionSkeleton label="Loading upcoming interviews…" />}>
            <UpcomingInterviewsSection />
          </Suspense>
          <Suspense fallback={<SectionSkeleton label="Loading offers…" />}>
            <PendingOffersSection />
          </Suspense>
        </div>
        <Suspense fallback={<SectionSkeleton label="Loading recent applications…" />}>
          <RecentApplicationsSection />
        </Suspense>
      </div>
    </WorkspacePage>
  );
}
