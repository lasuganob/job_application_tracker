import { Skeleton } from '@/components/ui/skeleton';

export default function ResumesLoading() {
  return (
    <main aria-busy="true" className="page-wrap dashboard-main">
      <p className="sr-only" role="status">Loading resumes…</p>
      <div aria-hidden="true" className="loading-heading">
        <Skeleton className="skeleton-title" />
      </div>
      <div aria-hidden="true" className="surface mb-5 max-w-2xl p-5"><Skeleton className="skeleton-lines" /></div>
      <div aria-hidden="true" className="surface p-4"><Skeleton className="skeleton-lines" /></div>
    </main>
  );
}
