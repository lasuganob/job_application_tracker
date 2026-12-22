import { notFound } from 'next/navigation';
import { WorkspacePage } from '@/components/layout/workspace-page';
import { ButtonLink } from '@/components/ui/button';
import { applicationStatusLabels } from '@/features/applications/application-status';
import { ReapplyForm } from '@/features/applications/reapply-form';
import { canReapply } from '@/features/applications/transitions';
import { getApplication } from '@/services/application-service';
import { getViewerProfile, requireViewer } from '@/services/current-user';

export default async function ReapplyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await requireViewer();
  const [result, profile] = await Promise.all([getApplication(viewer, id), getViewerProfile()]);
  if (!result.ok) {
    if (result.error === 'not-found') notFound();
    throw new Error('Application could not be loaded.');
  }
  const application = result.data;
  const title = `Re-apply: ${application.roleTitle} at ${application.companyName}`;

  if (!canReapply(application.status) || application.nextAttempt) {
    return (
      <WorkspacePage title={title}>
        <div className="state-card surface">
          <h2>Re-applying isn’t available</h2>
          <p>
            {application.nextAttempt
              ? 'A newer attempt already exists. Re-apply from the latest attempt instead.'
              : `You can re-apply only from Rejected, Ghosted, or Archived. This application is ${applicationStatusLabels[application.status]}.`}
          </p>
          <ButtonLink icon={application.nextAttempt ? 'forward' : 'back'} href={`/applications/${application.nextAttempt?.id ?? application.id}`} variant="primary">
            {application.nextAttempt ? 'Go to latest attempt' : 'Back to application'}
          </ButtonLink>
        </div>
      </WorkspacePage>
    );
  }

  return (
    <WorkspacePage title={title}>
      <div className="surface grid max-w-2xl gap-4 p-5">
        <p className="m-0">This creates a new attempt with status Applied, submitted now. The current attempt stays {applicationStatusLabels[application.status]}, and its history is kept and linked.</p>
        <ReapplyForm applicationId={application.id} timeZone={profile.timezone} />
      </div>
    </WorkspacePage>
  );
}
