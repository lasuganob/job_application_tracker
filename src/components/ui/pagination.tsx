import Link from 'next/link';

/**
 * Previous/next pagination that keeps the current query string.
 * `hrefForPage` builds each page link so callers control which parameters are preserved.
 */
export function Pagination({
  page,
  pageCount,
  hrefForPage,
  label = 'Pagination',
}: {
  page: number;
  pageCount: number;
  hrefForPage: (page: number) => string;
  label?: string;
}) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label={label} className="mt-4 flex flex-wrap items-center justify-between gap-3">
      {page > 1
        ? <Link className="secondary-button" href={hrefForPage(page - 1)} rel="prev">Previous page</Link>
        : <span aria-hidden="true" />}
      <p className="m-0 text-sm text-muted-foreground">Page {page} of {pageCount}</p>
      {page < pageCount
        ? <Link className="secondary-button" href={hrefForPage(page + 1)} rel="next">Next page</Link>
        : <span aria-hidden="true" />}
    </nav>
  );
}
