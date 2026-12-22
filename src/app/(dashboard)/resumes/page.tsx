import { ButtonLink } from '@/components/ui/button';
import { WorkspacePage } from '@/components/layout/workspace-page';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { ResumeUploadForm } from '@/features/resumes/resume-upload-form';
import { ResumesList } from '@/features/resumes/resumes-list';
import { timeZoneLabel } from '@/lib/utils/dates';
import { getViewerProfile, requireViewer } from '@/services/current-user';
import { listResumes } from '@/services/resume-service';

const notices: Record<string, string> = {
  deleted: 'Resume deleted. Applications that used it keep its file name, marked as deleted.',
};

export default async function ResumesPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const query = await searchParams;
  const viewer = await requireViewer();
  const [result, profile] = await Promise.all([listResumes(viewer), getViewerProfile()]);
  const notice = query.notice ? notices[query.notice] : undefined;

  return (
    <WorkspacePage
      description="The resumes you send. Choose one on each application to remember which version you used."
      title="Resumes"
    >
      {notice ? <p className="form-message form-success mb-5" role="status">{notice}</p> : null}

      <div className="grid gap-5">
        <section aria-labelledby="upload-heading" className="surface grid max-w-2xl gap-3 p-5">
          <h2 className="m-0 text-xl" id="upload-heading">Upload a resume</h2>
          <ResumeUploadForm />
        </section>

        <section aria-labelledby="library-heading" className="grid gap-3">
          <h2 className="m-0 text-xl" id="library-heading">Your resumes</h2>
          {!result.ok ? (
            <ErrorState
              action={<ButtonLink icon="reset" variant="primary" className="inline-button" href="/resumes">Try again</ButtonLink>}
              description="Your resumes couldn’t be loaded right now. Nothing has been changed."
              title="Resumes could not be loaded"
            />
          ) : result.data.length === 0 ? (
            <div className="surface">
              <EmptyState
                description="Upload the resume you send to employers. Then choose it when you add or edit an application, so you know which version each employer received."
                title="No resumes yet"
              />
            </div>
          ) : (
            <>
              <p className="m-0 text-sm text-muted-foreground">
                {result.data.length === 1 ? '1 resume' : `${result.data.length} resumes`}. Dates in {timeZoneLabel(profile.timezone)}.
              </p>
              <ResumesList resumes={result.data} timeZone={profile.timezone} />
            </>
          )}
        </section>
      </div>
    </WorkspacePage>
  );
}
