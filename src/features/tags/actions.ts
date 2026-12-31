'use server';

import { revalidatePath } from 'next/cache';
import type { ConfirmActionState } from '@/components/ui/dialog';
import { isUuid, readText } from '@/lib/utils/form-data';
import { getActionViewer } from '@/services/current-user';
import { mutateTag } from '@/services/tag-service';
import { validateTag } from './validation';

export async function changeTag(_: ConfirmActionState, form: FormData): Promise<ConfirmActionState> {
  const viewer = await getActionViewer();
  if (!viewer) return { status: 'error', message: 'Sign in again to manage tags.' };
  const kind = readText(form, 'operation');
  const id = readText(form, 'id');
  if ((kind !== 'create' && kind !== 'edit' && kind !== 'delete') ||
      (kind !== 'create' && !isUuid(id))) {
    return { status: 'error', message: 'Invalid tag request.' };
  }
  let error;
  if (kind === 'delete') {
    error = await mutateTag(viewer, { kind, id });
  } else {
    const result = validateTag(form);
    if (!result.value) return { status: 'error', message: result.error };
    error = await mutateTag(viewer, { kind, id, values: result.value });
  }
  if (error) return { status: 'error', message: error };
  revalidatePath('/', 'layout');
  return { status: 'success', message: kind === 'delete' ? 'Tag deleted.' : kind === 'create' ? 'Tag created.' : 'Tag updated.' };
}
