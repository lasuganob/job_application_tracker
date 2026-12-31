import { WorkspacePage } from '@/components/layout/workspace-page';
import { SectionSkeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return <WorkspacePage title="Settings"><SectionSkeleton label="Loading tags" /></WorkspacePage>;
}
