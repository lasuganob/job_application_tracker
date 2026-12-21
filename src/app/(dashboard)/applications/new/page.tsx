import { WorkspacePage } from '@/components/layout/workspace-page';
import { ApplicationForm } from '@/features/applications/application-form';
import { getViewerProfile } from '@/services/current-user';

export default async function NewApplicationPage() {
  const profile = await getViewerProfile();
  return (
    <WorkspacePage description="Track a role you’re considering or have already applied for." title="Add application">
      <ApplicationForm mode="create" timeZone={profile.timezone} />
    </WorkspacePage>
  );
}
