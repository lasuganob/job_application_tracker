import { ButtonIcon } from '@/components/ui/button';
import { ResumePreviewDialog } from './resume-preview-dialog';
import { ConfirmDialog } from '@/components/ui/dialog';
import { formatDate } from '@/lib/utils/dates';
import type { ResumeSummary } from '@/services/resume-service';
import { deleteResumeAction } from './actions';
import { resumeTypeLabels } from './validation';

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function applicationsLabel(count: number) {
  return count === 1 ? '1 application' : `${count} applications`;
}

function deleteDescription(resume: ResumeSummary) {
  if (resume.applicationCount === 0) {
    return <>It isn’t used by any applications. The file will be removed and can’t be downloaded anymore. This can’t be undone.</>;
  }
  return (
    <>
      It’s used by {applicationsLabel(resume.applicationCount)}.{' '}
      {resume.applicationCount === 1 ? 'That application keeps' : 'They’ll keep'} the file name, marked as deleted, and the
      file can’t be downloaded anymore. This can’t be undone.
    </>
  );
}

export function ResumesList({ resumes, timeZone }: { resumes: ResumeSummary[]; timeZone: string }) {
  return (
    <ul className="m-0 grid list-none gap-3 p-0">
      {resumes.map((resume) => (
        <li className="surface flex flex-wrap items-start justify-between gap-3 p-4" key={resume.id}>
          <div className="min-w-0">
            <h3 className="m-0 text-base wrap-anywhere">{resume.fileName}</h3>
            <p className="m-0 text-sm text-muted-foreground">
              {resumeTypeLabels[resume.contentType]} · {formatFileSize(resume.sizeBytes)} · Uploaded {formatDate(resume.createdAt, timeZone)}
            </p>
            <p className="m-0 text-sm text-muted-foreground">
              {resume.applicationCount === 0 ? 'Not used by any applications' : `Used by ${applicationsLabel(resume.applicationCount)}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {resume.contentType === 'application/pdf' && (
              <ResumePreviewDialog id={resume.id} fileName={resume.fileName} />
            )}
            {/* A plain link: the route signs a short-lived download URL on each click. */}
            <a className="secondary-button gap-2" href={`/api/resumes/${resume.id}/download`}>
              <ButtonIcon name="download" />Download<span className="sr-only"> {resume.fileName}</span>
            </a>
            <ConfirmDialog
              icon="delete"
              action={deleteResumeAction}
              confirmLabel="Delete resume"
              confirmVariant="destructive"
              description={<p className="m-0">{deleteDescription(resume)}</p>}
              hiddenFields={{ id: resume.id }}
              pendingLabel="Deleting…"
              title={`Delete ${resume.fileName}?`}
              triggerAccessibleLabel={`Delete ${resume.fileName}`}
              triggerLabel="Delete"
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
