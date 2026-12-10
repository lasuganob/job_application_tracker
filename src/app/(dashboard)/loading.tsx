export default function WorkspaceLoading() {
  return (
    <main aria-busy="true" className="page-wrap dashboard-main">
      <p className="sr-only" role="status">Loading workspace…</p>
      <span aria-hidden="true" className="skeleton-block skeleton-title max-w-full" />
    </main>
  );
}
