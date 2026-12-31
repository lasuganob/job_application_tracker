import { listTags } from '@/services/tag-service';
import { WorkspacePage } from '@/components/layout/workspace-page';
import { ApplicationForm } from '@/features/applications/application-form';
import { listCompanyNames } from '@/services/company-service';
import { getViewerProfile, requireViewer } from '@/services/current-user';
import { listSelectableResumes } from '@/services/resume-service';

export default async function NewApplicationPage() {
  const viewer = await requireViewer();
  const [profile, resumes, companyNames, tags] = await Promise.all([
    getViewerProfile(),
    listSelectableResumes(viewer),
    listCompanyNames(viewer),
    listTags(viewer),
  ]);
  return (
    <WorkspacePage description="Track a role you’re considering or have already applied for." title="Add application">
      {!resumes.ok ? (
        <p className="form-message form-warning mb-5" role="status">Your resumes couldn’t be loaded, so none can be chosen right now. You can add one later by editing the application.</p>
      ) : null}
      <ApplicationForm
        tags={tags}
        companyNames={companyNames.ok ? companyNames.data : []}
        mode="create"
        resumes={resumes.ok ? resumes.data : []}
        timeZone={profile.timezone}
      />
    </WorkspacePage>
  );
}
