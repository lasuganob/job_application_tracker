import { notFound } from 'next/navigation';
import { WorkspacePage } from '@/components/layout/workspace-page';
import { ApplicationForm } from '@/features/applications/application-form';
import { getApplication } from '@/services/application-service';
import { getViewerProfile, requireViewer } from '@/services/current-user';

export default async function EditApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await requireViewer();
  const [result, profile] = await Promise.all([getApplication(viewer, id), getViewerProfile()]);
  if (!result.ok) {
    if (result.error === 'not-found') notFound();
    throw new Error('Application could not be loaded.');
  }

  return (
    <WorkspacePage description="Correct the company or role. Status and dates change only through their own actions." title="Edit application">
      <ApplicationForm
        id={result.data.id}
        initial={{ companyName: result.data.companyName, roleTitle: result.data.roleTitle }}
        mode="edit"
        timeZone={profile.timezone}
      />
    </WorkspacePage>
  );
}
