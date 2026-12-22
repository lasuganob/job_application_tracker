import { cache } from 'react';
import type { ProfileInput } from '@/features/profile/validation';
import type { ValidImage } from '@/lib/utils/file-upload';
import type { ServiceResult } from './application-service';
import { getViewerProfile, requireViewer, type Viewer } from './current-user';
import { logServiceFailure } from './service-log';
import { signStorageUrl } from './storage-urls';

// Every query filters by the viewer's id in addition to RLS. Storage calls use the session-bound
// server client, so the avatars bucket policies (own folder only) apply too.

const BUCKET = 'avatars';

const logFailure = (operation: string, error: unknown) => logServiceFailure('profile-service', operation, error);

/** Updates only the viewer's own profile row (filtered by id here and by RLS). */
export async function updateProfile(viewer: Viewer, input: ProfileInput): Promise<ServiceResult<null>> {
  try {
    const { data, error } = await viewer.supabase
      .from('profiles')
      .update({ full_name: input.fullName, timezone: input.timezone })
      .eq('id', viewer.userId)
      .select('id')
      .maybeSingle();
    if (error) {
      logFailure('updateProfile', error);
      return { ok: false, error: 'failed' };
    }
    if (!data) return { ok: false, error: 'not-found' };
    return { ok: true, data: null };
  } catch (error) {
    logFailure('updateProfile', error);
    return { ok: false, error: 'failed' };
  }
}

/**
 * A signed link for the current viewer's photo, or null if there is none or it could not be signed.
 * Cached per request, so the layout and the Profile page share one Storage call.
 */
export const getViewerAvatarUrl = cache(async (): Promise<string | null> => {
  const [viewer, profile] = await Promise.all([requireViewer(), getViewerProfile()]);
  return signStorageUrl(viewer, BUCKET, profile.avatarPath, 'profile-service');
});

async function loadAvatarPath(viewer: Viewer): Promise<ServiceResult<{ avatarPath: string | null }>> {
  const { data, error } = await viewer.supabase
    .from('profiles')
    .select('avatar_path')
    .eq('id', viewer.userId)
    .maybeSingle();
  if (error) {
    logFailure('loadAvatarPath', error);
    return { ok: false, error: 'failed' };
  }
  if (!data) return { ok: false, error: 'not-found' };
  return { ok: true, data: { avatarPath: data.avatar_path } };
}

async function removeAvatarObject(viewer: Viewer, path: string, operation: string) {
  const { error } = await viewer.supabase.storage.from(BUCKET).remove([path]);
  if (error) logFailure(`${operation} (orphaned file)`, error);
}

/**
 * Uploads a new photo under a fresh path (never overwriting), points the profile at it, then
 * removes the previous file. If the profile update fails, the new file is removed again.
 */
export async function setAvatar(viewer: Viewer, image: ValidImage, bytes: Uint8Array): Promise<ServiceResult<null>> {
  try {
    const current = await loadAvatarPath(viewer);
    if (!current.ok) return current;

    const path = `${viewer.userId}/${crypto.randomUUID()}.${image.extension}`;
    const upload = await viewer.supabase.storage.from(BUCKET).upload(path, new Blob([new Uint8Array(bytes)], { type: image.contentType }), {
      contentType: image.contentType,
      upsert: false,
    });
    if (upload.error) {
      logFailure('setAvatar.upload', upload.error);
      return { ok: false, error: 'failed' };
    }

    const { data, error } = await viewer.supabase
      .from('profiles')
      .update({ avatar_path: path })
      .eq('id', viewer.userId)
      .select('id')
      .maybeSingle();
    if (error || !data) {
      if (error) logFailure('setAvatar.update', error);
      await removeAvatarObject(viewer, path, 'setAvatar.cleanup');
      return { ok: false, error: error ? 'failed' : 'not-found' };
    }

    if (current.data.avatarPath) await removeAvatarObject(viewer, current.data.avatarPath, 'setAvatar.removePrevious');
    return { ok: true, data: null };
  } catch (error) {
    logFailure('setAvatar', error);
    return { ok: false, error: 'failed' };
  }
}

export async function removeAvatar(viewer: Viewer): Promise<ServiceResult<null>> {
  try {
    const current = await loadAvatarPath(viewer);
    if (!current.ok) return current;
    if (!current.data.avatarPath) return { ok: true, data: null };

    const { error } = await viewer.supabase
      .from('profiles')
      .update({ avatar_path: null })
      .eq('id', viewer.userId);
    if (error) {
      logFailure('removeAvatar', error);
      return { ok: false, error: 'failed' };
    }
    await removeAvatarObject(viewer, current.data.avatarPath, 'removeAvatar.remove');
    return { ok: true, data: null };
  } catch (error) {
    logFailure('removeAvatar', error);
    return { ok: false, error: 'failed' };
  }
}
