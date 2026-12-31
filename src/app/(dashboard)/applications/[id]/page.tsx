import { TagBadges } from '@/features/tags/tag-badges';
import { ResumePreviewDialog } from '@/features/resumes/resume-preview-dialog';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { WorkspacePage } from '@/components/layout/workspace-page';
import { ButtonIcon, ButtonLink } from '@/components/ui/button';
import { applicationSourceLabels } from '@/features/applications/application-details';
import { applicationStatusLabels } from '@/features/applications/application-status';
import { ActivitySection, InterviewsSection, OffersSection } from '@/features/applications/detail-sections';
import { PriorityBadge } from '@/features/applications/priority-badge';
import { StatusActions } from '@/features/applications/status-actions';
import { StatusBadge } from '@/features/applications/status-badge';
import { allowedNextStatuses, canReapply, checkStatusChange } from '@/features/applications/transitions';
import { SectionSkeleton } from '@/components/ui/skeleton';
import { formatDate, formatDateTime, timeZoneLabel } from '@/lib/utils/dates';
import { CompanyLogo } from '@/features/companies/company-logo';
import { getApplication } from '@/services/application-service';
import { signLogoUrl } from '@/services/company-service';
import { getViewerProfile, requireViewer } from '@/services/current-user';

const notices: Record<string, string> = {
  created: 'Application added.',
  updated: 'Changes saved.',
  reapplied: 'New attempt created. The previous attempt and its history are linked below.',
};

export default async function ApplicationDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string; activityPage?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const viewer = await requireViewer();
  const [result, profile] = await Promise.all([getApplication(viewer, id), getViewerProfile()]);
  if (!result.ok) {
    if (result.error === 'not-found') notFound();
    throw new Error('Application could not be loaded.');
  }

  const application = result.data;
  const tz = profile.timezone;
  const logoUrl = await signLogoUrl(viewer, application.companyLogoPath);
  const notSet = <span className="text-muted-foreground">Not set</span>;
  const notice = query.notice ? notices[query.notice] : undefined;
  const activityPage = Math.max(1, Number.parseInt(query.activityPage ?? '1', 10) || 1);

  // Offer only transitions the server will accept; explain any blocked by the applied-date rule.
  const nextStatuses = allowedNextStatuses(application.status).filter((to) => checkStatusChange(application, to).ok);
  const blockedByDate = allowedNextStatuses(application.status).length !== nextStatuses.length;
  const reapplyAvailable = canReapply(application.status) && !application.nextAttempt;

  return (
    <WorkspacePage
      actions={<ButtonLink icon="edit" href={`/applications/${application.id}/edit`}>Edit details</ButtonLink>}
      description={(
        <span className="inline-flex max-w-full items-center gap-2">
          <CompanyLogo decorative name={application.companyName} size="sm" url={logoUrl} />
          <Link className="font-semibold text-primary underline wrap-anywhere" href={`/companies/${application.companyId}`}>
            {application.companyName}
          </Link>
        </span>
      )}
      eyebrow="Application"
      title={application.roleTitle}
    >
      {notice ? <p className="form-message form-success mb-5" role="status">{notice}</p> : null}

      <div className="grid gap-5">
        <section aria-labelledby="overview-heading" className="surface grid gap-4 p-5">
          <h2 className="sr-only" id="overview-heading">Overview</h2>
          <dl className="m-0 grid gap-4 sm:grid-cols-3">
            <div><dt className="text-sm text-muted-foreground">Status</dt><dd className="m-0 mt-1"><StatusBadge status={application.status} /></dd></div>
            <div>
              <dt className="text-sm text-muted-foreground">Applied</dt>
              <dd className="m-0 mt-1">{application.appliedAt ? formatDateTime(application.appliedAt, tz) : 'Not applied yet'}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Last activity</dt>
              <dd className="m-0 mt-1">{formatDateTime(application.lastActivityAt, tz)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Source</dt>
              <dd className="m-0 mt-1">{application.source ? applicationSourceLabels[application.source] : notSet}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Priority</dt>
              <dd className="m-0 mt-1">{application.priority ? <PriorityBadge priority={application.priority} /> : notSet}</dd>
            </div>
            <div id="tags" className="min-w-0">
              <dt className="text-sm text-muted-foreground">Tags</dt>
              <dd className="m-0">{application.tags.length ? <TagBadges tags={application.tags} /> : notSet}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Resume</dt>
              <dd className="m-0 mt-1 wrap-anywhere">
                {!application.resume ? notSet : application.resume.deleted ? (
                  <span className="text-muted-foreground">{application.resume.fileName} (deleted)</span>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{application.resume.fileName}</span>
                    {application.resume.contentType === 'application/pdf' && (
                      <ResumePreviewDialog id={application.resume.id} fileName={application.resume.fileName} />
                    )}
                    <a className="secondary-button gap-2" href={`/api/resumes/${application.resume.id}/download`}><ButtonIcon name="download" />Download</a>
                  </div>
                )}
              </dd>
            </div>
            <div className="sm:col-span-3">
              <dt className="text-sm text-muted-foreground">Job posting</dt>
              <dd className="m-0 mt-1 wrap-anywhere">
                {application.jobUrl ? (
                  <a className="text-primary underline" href={application.jobUrl} rel="noopener noreferrer" target="_blank">
                    {application.jobUrl}<span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : notSet}
              </dd>
            </div>
          </dl>
          {application.notes ? (
            <div className="grid gap-1 border-t border-border pt-3">
              <h3 className="m-0 text-sm font-semibold text-muted-foreground">Notes</h3>
              <p className="m-0 whitespace-pre-wrap wrap-anywhere">{application.notes}</p>
            </div>
          ) : null}
          <p className="m-0 text-sm text-muted-foreground">Times in {timeZoneLabel(tz)}.</p>
        </section>

        <section aria-labelledby="status-heading" className="surface grid gap-3 p-5">
          <h2 className="m-0 text-xl" id="status-heading">Status</h2>
          <StatusActions
            applicationId={application.id}
            blockedReason={blockedByDate ? 'Moving past Applied needs a submission date, which this application doesn’t have.' : undefined}
            nextStatuses={nextStatuses}
            status={application.status}
          />
          {reapplyAvailable ? (
            <div className="grid gap-2 border-t border-border pt-3">
              <p className="m-0 text-sm text-muted-foreground">Applying again? Re-applying creates a new attempt and keeps this one as history.</p>
              <div><ButtonLink icon="reapply" href={`/applications/${application.id}/reapply`} variant="primary">Re-apply</ButtonLink></div>
            </div>
          ) : null}
        </section>

        {application.previousAttempt || application.nextAttempt ? (
          <section aria-labelledby="attempts-heading" className="surface grid gap-3 p-5">
            <h2 className="m-0 text-xl" id="attempts-heading">Attempt history</h2>
            <ul className="m-0 grid list-none gap-2 p-0">
              {application.previousAttempt ? (
                <li>
                  <Link className="font-semibold text-primary underline" href={`/applications/${application.previousAttempt.id}`}>Previous attempt</Link>
                  {' '}— {applicationStatusLabels[application.previousAttempt.status]}, added {formatDate(application.previousAttempt.createdAt, tz)}
                </li>
              ) : null}
              {application.nextAttempt ? (
                <li>
                  <Link className="font-semibold text-primary underline" href={`/applications/${application.nextAttempt.id}`}>Later attempt</Link>
                  {' '}— {applicationStatusLabels[application.nextAttempt.status]}, added {formatDate(application.nextAttempt.createdAt, tz)}
                </li>
              ) : null}
            </ul>
          </section>
        ) : null}

        <Suspense fallback={<SectionSkeleton label="Loading interviews…" />}>
          <InterviewsSection applicationId={application.id} />
        </Suspense>
        <Suspense fallback={<SectionSkeleton label="Loading offers…" />}>
          <OffersSection applicationId={application.id} />
        </Suspense>
        <Suspense fallback={<SectionSkeleton label="Loading activity…" />}>
          <ActivitySection applicationId={application.id} page={activityPage} />
        </Suspense>
      </div>
    </WorkspacePage>
  );
}
