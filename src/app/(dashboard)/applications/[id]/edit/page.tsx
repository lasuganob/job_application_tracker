import { listTags } from '@/services/tag-service';
import { notFound } from 'next/navigation';
import { WorkspacePage } from '@/components/layout/workspace-page';
import { ApplicationForm } from '@/features/applications/application-form';
import { getApplication } from '@/services/application-service';
import { listCompanyNames } from '@/services/company-service';
import { getViewerProfile, requireViewer } from '@/services/current-user';
import { listSelectableResumes } from '@/services/resume-service';

export default async function EditApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await requireViewer();
  const [result, profile, resumes, companyNames, tags] = await Promise.all([
    getApplication(viewer, id),
    getViewerProfile(),
    listSelectableResumes(viewer),
    listCompanyNames(viewer),
    listTags(viewer),
  ]);
  if (!result.ok) {
    if (result.error === 'not-found') notFound();
    throw new Error('Application could not be loaded.');
  }
  // Without the resume list, saving could only keep or clear the current resume, so stop here instead.
  if (!resumes.ok) throw new Error('Resumes could not be loaded.');

  const application = result.data;
  return (
    <WorkspacePage description="Update the details of this application. Status and dates change only through their own actions." title="Edit application">
      <ApplicationForm
        tags={tags}
        initialTags={application.tags.map(tag => tag.id)}
        companyNames={companyNames.ok ? companyNames.data : []}
        currentResume={application.resume}
        id={application.id}
        initial={{
          companyName: application.companyName,
          roleTitle: application.roleTitle,
          source: application.source ?? '',
          jobUrl: application.jobUrl ?? '',
          priority: application.priority ?? '',
          notes: application.notes ?? '',
          resumeId: application.resume?.id ?? '',
        }}
        mode="edit"
        resumes={resumes.data}
        timeZone={profile.timezone}
      />
    </WorkspacePage>
  );
}
