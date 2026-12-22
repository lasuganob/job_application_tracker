import { detectFileKind, fileExtension, sanitizeFileName } from '@/lib/utils/file-upload';

/** 5 MB, matching the resumes table CHECK constraint and the Storage bucket limit. */
export const RESUME_MAX_BYTES = 5 * 1024 * 1024;

export const resumeContentTypes = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
} as const;

export type ResumeExtension = keyof typeof resumeContentTypes;
export type ResumeContentType = (typeof resumeContentTypes)[ResumeExtension];

export const resumeTypeLabels: Record<ResumeContentType, string> = {
  'application/pdf': 'PDF',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word',
};

export function isResumeContentType(value: unknown): value is ResumeContentType {
  return value === resumeContentTypes.pdf || value === resumeContentTypes.docx;
}

export type UploadedFileInput = { name: string; size: number; bytes: Uint8Array };

export type ValidResume = {
  fileName: string;
  extension: ResumeExtension;
  contentType: ResumeContentType;
  sizeBytes: number;
};

const wrongTypeMessage = 'Upload a PDF or Word (.docx) file. The file’s content must match its extension.';

/**
 * The type is decided by the file content: a PDF must start with %PDF-, and a .docx must be a ZIP
 * archive with a .docx extension. A renamed file (for example a .pdf that is really a ZIP) is
 * rejected. The browser-supplied type is ignored.
 */
export function validateResumeFile(file: UploadedFileInput | null): { ok: true; value: ValidResume } | { ok: false; error: string } {
  if (!file || file.size === 0) return { ok: false, error: 'Choose a file to upload.' };
  if (file.size > RESUME_MAX_BYTES) return { ok: false, error: 'Choose a file that is 5 MB or smaller.' };

  const kind = detectFileKind(file.bytes);
  const extension = fileExtension(sanitizeFileName(file.name, ''));

  let resumeExtension: ResumeExtension;
  if (kind === 'pdf' && extension === 'pdf') resumeExtension = 'pdf';
  else if (kind === 'zip' && extension === 'docx') resumeExtension = 'docx';
  else return { ok: false, error: wrongTypeMessage };

  return {
    ok: true,
    value: {
      fileName: sanitizeFileName(file.name, `resume.${resumeExtension}`),
      extension: resumeExtension,
      contentType: resumeContentTypes[resumeExtension],
      sizeBytes: file.size,
    },
  };
}
