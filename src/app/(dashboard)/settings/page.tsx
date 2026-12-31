import { WorkspacePage } from '@/components/layout/workspace-page';
import { TagManager } from '@/features/tags/tag-manager';
import { requireViewer } from '@/services/current-user';
import { listTags } from '@/services/tag-service';

export default async function SettingsPage() {
  const viewer = await requireViewer();
  return (
    <WorkspacePage title="Settings">
      <TagManager tags={await listTags(viewer)} />
    </WorkspacePage>
  );
}
