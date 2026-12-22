import { isResumeContentType, type ResumeContentType, type ValidResume } from '@/features/resumes/validation';
import { isUuid } from '@/lib/utils/form-data';
import type { Viewer } from './current-user';
import { logServiceFailure } from './service-log';

// Every query filters by the viewer's user_id in addition to RLS. Storage calls use the
// session-bound server client, so the Storage policies (own folder only) apply too.

const BUCKET = 'resumes';
const DOWNLOAD_URL_SECONDS = 60;

export type ResumeFailure = 'not-found' | 'failed';
export type ResumeResult<T> = { ok: true; data: T } | { ok: false; error: ResumeFailure };

export type ResumeSummary = {
  id: string;
  fileName: string;
  contentType: ResumeContentType;
  sizeBytes: number;
  createdAt: string;
  /** Applications (any attempt) that recorded this resume. */
  applicationCount: number;
};

const logFailure = (operation: string, error: unknown) => logServiceFailure('resume-service', operation, error);

/** Active (not deleted) resumes, newest first, with how many applications used each one. */
export async function listResumes(viewer: Viewer): Promise<ResumeResult<ResumeSummary[]>> {
  try {
    const { data, error } = await viewer.supabase
      .from('resumes')
      .select('id, file_name, content_type, size_bytes, created_at, applications(count)')
      .eq('user_id', viewer.userId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(500);
    if (error || !data) {
      logFailure('listResumes', error);
      return { ok: false, error: 'failed' };
    }
    const resumes: ResumeSummary[] = [];
    for (const row of data) {
      if (!isResumeContentType(row.content_type)) continue;
      resumes.push({
        id: row.id,
        fileName: row.file_name,
        contentType: row.content_type,
        sizeBytes: row.size_bytes,
        createdAt: row.created_at,
        applicationCount: row.applications[0]?.count ?? 0,
      });
    }
    return { ok: true, data: resumes };
  } catch (error) {
    logFailure('listResumes', error);
    return { ok: false, error: 'failed' };
  }
}

export type SelectableResume = { id: string; fileName: string; createdAt: string };

/** Active resumes for the application form. */
export async function listSelectableResumes(viewer: Viewer): Promise<ResumeResult<SelectableResume[]>> {
  try {
    const { data, error } = await viewer.supabase
      .from('resumes')
      .select('id, file_name, created_at')
      .eq('user_id', viewer.userId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(500);
    if (error || !data) {
      logFailure('listSelectableResumes', error);
      return { ok: false, error: 'failed' };
    }
    return { ok: true, data: data.map((row) => ({ id: row.id, fileName: row.file_name, createdAt: row.created_at })) };
  } catch (error) {
    logFailure('listSelectableResumes', error);
    return { ok: false, error: 'failed' };
  }
}

/**
 * Uploads the file, then records it. If recording fails the uploaded object is removed, so there is
 * never a row without a file. Files are never overwritten (upsert: false).
 */
export async function uploadResume(viewer: Viewer, resume: ValidResume, bytes: Uint8Array): Promise<ResumeResult<{ id: string }>> {
  const id = crypto.randomUUID();
  const path = `${viewer.userId}/${id}.${resume.extension}`;
  const storage = viewer.supabase.storage.from(BUCKET);
  try {
    const upload = await storage.upload(path, new Blob([new Uint8Array(bytes)], { type: resume.contentType }), {
      contentType: resume.contentType,
      upsert: false,
    });
    if (upload.error) {
      logFailure('uploadResume.upload', upload.error);
      return { ok: false, error: 'failed' };
    }

    const { error } = await viewer.supabase.from('resumes').insert({
      id,
      user_id: viewer.userId,
      file_name: resume.fileName,
      storage_path: path,
      content_type: resume.contentType,
      size_bytes: resume.sizeBytes,
    });
    if (error) {
      logFailure('uploadResume.insert', error);
      const cleanup = await storage.remove([path]);
      if (cleanup.error) logFailure('uploadResume.cleanup (orphaned file)', cleanup.error);
      return { ok: false, error: 'failed' };
    }
    return { ok: true, data: { id } };
  } catch (error) {
    logFailure('uploadResume', error);
    return { ok: false, error: 'failed' };
  }
}

/**
 * Soft-deletes the resume (D6), then removes its file. Applications that used it keep the file name.
 * If removing the file fails it is logged as orphaned; the resume is already deleted for the user.
 */
export async function deleteResume(viewer: Viewer, id: string): Promise<ResumeResult<{ fileName: string }>> {
  if (!isUuid(id)) return { ok: false, error: 'not-found' };
  try {
    const { data, error } = await viewer.supabase
      .from('resumes')
      .update({ deleted_at: new Date().toISOString() })
      .eq('user_id', viewer.userId)
      .eq('id', id)
      .is('deleted_at', null)
      .select('file_name, storage_path')
      .maybeSingle();
    if (error) {
      logFailure('deleteResume', error);
      return { ok: false, error: 'failed' };
    }
    if (!data) return { ok: false, error: 'not-found' };

    const removal = await viewer.supabase.storage.from(BUCKET).remove([data.storage_path]);
    if (removal.error) logFailure('deleteResume.remove (orphaned file)', removal.error);
    return { ok: true, data: { fileName: data.file_name } };
  } catch (error) {
    logFailure('deleteResume', error);
    return { ok: false, error: 'failed' };
  }
}

export async function getResumePreview(viewer: Viewer, id: string): Promise<ResumeResult<Blob>> {
  if (!isUuid(id)) return { ok: false, error: 'not-found' };
  try {
    const { data, error } = await viewer.supabase
      .from('resumes')
      .select('storage_path')
      .eq('user_id', viewer.userId)
      .eq('id', id)
      .eq('content_type', 'application/pdf')
      .is('deleted_at', null)
      .maybeSingle();
    if (error) throw error;
    if (!data) return { ok: false, error: 'not-found' };

    const file = await viewer.supabase.storage.from(BUCKET).download(data.storage_path);
    if (file.error) throw file.error;
    if (await file.data.slice(0, 5).text() !== '%PDF-') return { ok: false, error: 'failed' };
    return { ok: true, data: file.data };
  } catch (error) {
    logFailure('getResumePreview', error);
    return { ok: false, error: 'failed' };
  }
}

/** A short-lived signed download link for the viewer's own, not deleted resume. */
export async function createResumeDownloadUrl(viewer: Viewer, id: string): Promise<ResumeResult<{ url: string }>> {
  if (!isUuid(id)) return { ok: false, error: 'not-found' };
  try {
    const { data, error } = await viewer.supabase
      .from('resumes')
      .select('file_name, storage_path')
      .eq('user_id', viewer.userId)
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle();
    if (error) {
      logFailure('createResumeDownloadUrl', error);
      return { ok: false, error: 'failed' };
    }
    if (!data) return { ok: false, error: 'not-found' };

    const signed = await viewer.supabase.storage
      .from(BUCKET)
      .createSignedUrl(data.storage_path, DOWNLOAD_URL_SECONDS, { download: data.file_name });
    if (signed.error || !signed.data) {
      logFailure('createResumeDownloadUrl.sign', signed.error);
      return { ok: false, error: 'failed' };
    }
    return { ok: true, data: { url: signed.data.signedUrl } };
  } catch (error) {
    logFailure('createResumeDownloadUrl', error);
    return { ok: false, error: 'failed' };
  }
}
