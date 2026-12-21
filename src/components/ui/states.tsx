import type { ReactNode } from 'react';

/** Explains an empty view and offers the next useful action. */
export function EmptyState({
  title,
  description,
  action,
  headingLevel = 3,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <div className="empty-state">
      <Heading>{title}</Heading>
      <p>{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/** Section-level failure. Never used to stand in for an empty result. */
export function ErrorState({
  title = 'This section could not be loaded',
  description = 'Something went wrong while loading this information. Please try again.',
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="state-card surface" role="alert">
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}
