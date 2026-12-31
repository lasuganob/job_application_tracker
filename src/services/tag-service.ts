import { compareTags, type CatalogTag } from '@/features/tags/validation';
import type { Viewer } from './current-user';
import { logServiceFailure } from './service-log';

export async function listTags(viewer: Viewer): Promise<CatalogTag[]> {
  const { data, error } = await viewer.supabase.from('tags')
    .select('id,name,color,category,application_tags(count)')
    .or(`user_id.is.null,user_id.eq.${viewer.userId}`)
    .eq('application_tags.user_id', viewer.userId);
  if (error) {
    logServiceFailure('tag-service', 'listTags', error);
    throw new Error('Tags could not be loaded.');
  }
  return data.map(({ application_tags, ...tag }) => ({
    ...tag, count: application_tags[0]?.count ?? 0,
  })).sort(compareTags);
}

type Mutation = { kind: 'delete'; id: string }
  | { kind: 'create'; values: { name: string; color: string } }
  | { kind: 'edit'; id: string; values: { name: string; color: string } };

export async function mutateTag(viewer: Viewer, change: Mutation) {
  const table = viewer.supabase.from('tags');
  const query = change.kind === 'create' ? table.insert(change.values)
    : (change.kind === 'delete' ? table.delete() : table.update(change.values))
      .eq('id', change.id).eq('user_id', viewer.userId);
  const { data, error } = await query.select('id').maybeSingle();
  if (error?.code === '23505') return 'That tag name is already in use.';
  if (error) {
    logServiceFailure('tag-service', change.kind, error);
    return 'Could not save your change. Please try again.';
  }
  return data ? null : 'This tag is unavailable. Refresh Settings and try again.';
}
