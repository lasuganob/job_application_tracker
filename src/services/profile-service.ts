import type { ProfileInput } from '@/features/profile/validation';
import type { ServiceResult } from './application-service';
import type { Viewer } from './current-user';
import { logServiceFailure } from './service-log';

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
      logServiceFailure('profile-service', 'updateProfile', error);
      return { ok: false, error: 'failed' };
    }
    if (!data) return { ok: false, error: 'not-found' };
    return { ok: true, data: null };
  } catch (error) {
    logServiceFailure('profile-service', 'updateProfile', error);
    return { ok: false, error: 'failed' };
  }
}
