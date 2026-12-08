export default function DashboardLoading() {
  return (
    <main aria-busy="true" className="page-wrap dashboard-main">
      <p className="sr-only" role="status">Loading your dashboard…</p>
      <div aria-hidden="true" className="loading-heading">
        <span className="skeleton-block skeleton-short" />
        <span className="skeleton-block skeleton-title" />
      </div>
      <div aria-hidden="true" className="summary-grid">
        <div className="surface metric-card"><span className="skeleton-block skeleton-short" /><span className="skeleton-block skeleton-number" /></div>
        <div className="surface metric-card"><span className="skeleton-block skeleton-short" /><span className="skeleton-block skeleton-number" /></div>
        <div className="surface status-summary"><span className="skeleton-block skeleton-short" /><span className="skeleton-block skeleton-lines" /></div>
      </div>
      <div aria-hidden="true" className="surface recent-card"><span className="skeleton-block skeleton-short" /><span className="skeleton-block skeleton-lines" /></div>
    </main>
  );
}
