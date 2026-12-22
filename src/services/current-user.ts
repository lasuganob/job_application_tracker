import { redirect } from 'next/navigation';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import { DEFAULT_TIMEZONE, isValidTimeZone } from '@/lib/utils/dates';

export type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export type Viewer = {
  supabase: ServerSupabaseClient;
  userId: string;
  email: string;
};

/**
 * The verified user for this request (auth.getUser validates the session with Supabase Auth).
 * Redirects to sign-in when there is no valid session. Cached per request.
 */
export const requireViewer = cache(async (): Promise<Viewer> => {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/sign-in');
  return { supabase, userId: user.id, email: user.email ?? '' };
});

/** For Server Actions: returns null instead of redirecting so the action can report an error. */
export async function getActionViewer(): Promise<Viewer | null> {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return null;
    return { supabase, userId: user.id, email: user.email ?? '' };
  } catch {
    return null;
  }
}

export type ViewerProfile = {
  fullName: string | null;
  timezone: string;
  /** Object path in the avatars bucket, or null when there is no photo. */
  avatarPath: string | null;
  /** True when the profile could not be read; timezone then falls back to the default. */
  loadFailed: boolean;
};

export async function loadProfile(viewer: Viewer): Promise<ViewerProfile> {
  try {
    const { data, error } = await viewer.supabase
      .from('profiles')
      .select('full_name, timezone, avatar_path')
      .eq('id', viewer.userId)
      .maybeSingle();
    if (error) return { fullName: null, timezone: DEFAULT_TIMEZONE, avatarPath: null, loadFailed: true };
    return {
      fullName: data?.full_name?.trim() || null,
      timezone: isValidTimeZone(data?.timezone) ? data.timezone : DEFAULT_TIMEZONE,
      avatarPath: data?.avatar_path ?? null,
      loadFailed: false,
    };
  } catch {
    return { fullName: null, timezone: DEFAULT_TIMEZONE, avatarPath: null, loadFailed: true };
  }
}

/** Profile for the current request. Cached per request. */
export const getViewerProfile = cache(async (): Promise<ViewerProfile> => loadProfile(await requireViewer()));

export function initialsFor(fullName: string | null, email: string): string {
  const words = (fullName ?? '').split(/\s+/).filter(Boolean);
  if (words.length > 0) {
    return words.slice(0, 2).map((word) => word[0]).join('').toUpperCase();
  }
  return (email[0] ?? '?').toUpperCase();
}
