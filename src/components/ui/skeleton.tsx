/** Decorative loading placeholder. Pair it with an accessible loading message in the busy region. */
export function Skeleton({ className }: { className: string }) {
  return <span aria-hidden="true" className={`skeleton-block ${className}`} />;
}

export function LoadingRegion({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div aria-busy="true">
      <p className="sr-only" role="status">{label}</p>
      {children}
    </div>
  );
}

/** Placeholder for a card-shaped page section while it streams in. */
export function SectionSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="surface recent-card">
      <p className="sr-only" role="status">{label}</p>
      <Skeleton className="skeleton-short" />
      <Skeleton className="skeleton-lines" />
    </div>
  );
}
