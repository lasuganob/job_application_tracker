import type { Viewer } from './current-user';
import { logServiceFailure } from './service-log';

/**
 * Image links (logos, profile photos) last an hour; pages are rendered per request, so they are
 * always fresh when served.
 */
export const IMAGE_URL_SECONDS = 60 * 60;

/**
 * Signs many object paths in one request with the viewer's own session, so the bucket's Storage
 * policies (own folder only) apply. Missing or failed signatures are left out of the map.
 */
export async function signStorageUrls(viewer: Viewer, bucket: string, paths: string[], scope: string): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  if (paths.length === 0) return urls;
  const { data, error } = await viewer.supabase.storage.from(bucket).createSignedUrls(paths, IMAGE_URL_SECONDS);
  if (error || !data) {
    logServiceFailure(scope, 'signStorageUrls', error);
    return urls;
  }
  for (const entry of data) {
    if (entry.path && entry.signedUrl && !entry.error) urls.set(entry.path, entry.signedUrl);
  }
  return urls;
}

/** A signed link for one object, or null if there is none or it could not be signed. */
export async function signStorageUrl(viewer: Viewer, bucket: string, path: string | null, scope: string): Promise<string | null> {
  if (!path) return null;
  try {
    return (await signStorageUrls(viewer, bucket, [path], scope)).get(path) ?? null;
  } catch (error) {
    logServiceFailure(scope, 'signStorageUrl', error);
    return null;
  }
}
