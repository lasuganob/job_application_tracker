import Link from 'next/link';
import { tagColors, type Tag } from './validation';

export function TagBadge({ tag }: { tag: Pick<Tag, 'name' | 'color'> }) {
  const colors = tagColors[tag.color as keyof typeof tagColors] ?? tagColors.slate;
  return <span className={`inline-block max-w-full rounded px-2 py-1 text-xs font-medium wrap-anywhere ${colors}`}>{tag.name}</span>;
}

export function TagBadges({ tags, applicationId }: { tags: Tag[]; applicationId?: string }) {
  if (!tags.length) return null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      {(applicationId ? tags.slice(0, 3) : tags).map(tag => <TagBadge key={tag.id} tag={tag} />)}
      {applicationId && tags.length > 3 && (
        <Link className="text-sm text-primary underline" href={`/applications/${applicationId}#tags`}>
          +{tags.length - 3}<span className="sr-only"> more tags. View all tags</span>
        </Link>
      )}
    </div>
  );
}
