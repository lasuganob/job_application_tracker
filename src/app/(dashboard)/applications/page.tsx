import { listTags } from '@/services/tag-service';
import { TagPicker } from '@/features/tags/tag-picker';
import { TagBadges } from '@/features/tags/tag-badges';
import Link from 'next/link';
import { WorkspacePage } from '@/components/layout/workspace-page';
import { Button, ButtonLink } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { applicationStatuses, applicationStatusLabels } from '@/features/applications/application-status';
import {
  APPLICATIONS_PAGE_SIZE,
  hasActiveFilters,
  listParamsToQuery,
  listSortLabels,
  listSorts,
  parseListParams,
} from '@/features/applications/list-params';
import { PriorityBadge } from '@/features/applications/priority-badge';
import { StatusBadge } from '@/features/applications/status-badge';
import { CompanyLogo } from '@/features/companies/company-logo';
import { signLogoUrls } from '@/services/company-service';
import { formatDate, timeZoneLabel } from '@/lib/utils/dates';
import { listApplications } from '@/services/application-service';
import { getViewerProfile, requireViewer } from '@/services/current-user';

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseListParams(await searchParams);
  const viewer = await requireViewer();
  const [result, profile, tags] = await Promise.all([listApplications(viewer, params), getViewerProfile(), listTags(viewer)]);
  const paths = result.ok ? result.data.rows.flatMap(row => row.companyLogoPath ? [row.companyLogoPath] : []) : [];
  const logos = await signLogoUrls(viewer, [...new Set(paths)]);

  function companyLabel(row: { companyName: string; companyLogoPath: string | null }) {
    const url = row.companyLogoPath ? logos.get(row.companyLogoPath) ?? null : null;
    return (
      <span className="flex items-center gap-2">
        <CompanyLogo decorative name={row.companyName} size="sm" url={url} />
        <span>{row.companyName}</span>
      </span>
    );
  }

  const filtered = hasActiveFilters(params);
  const addAction = <ButtonLink icon="add" href="/applications/new" variant="primary">Add application</ButtonLink>;

  return (
    <WorkspacePage actions={addAction} description="Every application attempt you’re tracking." title="Applications">
      <form key={listParamsToQuery(params)} action="/applications" className="surface mb-5 grid gap-4 p-4" role="search">
        <div className="grid gap-4 md:grid-cols-[1fr_auto]">
          <div className="field">
            <label htmlFor="q">Search company or role</label>
            <input defaultValue={params.q} id="q" maxLength={100} name="q" type="search" />
          </div>
          <div className="field">
            <label htmlFor="sort">Sort by</label>
            <select defaultValue={params.sort} id="sort" name="sort">
              {listSorts.map((sort) => <option key={sort} value={sort}>{listSortLabels[sort]}</option>)}
            </select>
          </div>
        </div>
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2 text-sm font-semibold">Status</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {applicationStatuses.map((status) => (
              <label className="inline-flex min-h-11 items-center gap-2" key={status}>
                <input className="size-4" defaultChecked={params.statuses.includes(status)} name="status" type="checkbox" value={status} />
                {applicationStatusLabels[status]}
              </label>
            ))}
          </div>
        </fieldset>
        <TagPicker tags={tags} initial={params.tags} />
        <div className="flex flex-wrap gap-2">
          <Button icon="filter" variant="primary" type="submit">Apply filters</Button>
          {filtered ? <ButtonLink icon="reset" href="/applications">Clear filters</ButtonLink> : null}
        </div>
      </form>

      {!result.ok ? (
        <ErrorState
          action={<ButtonLink icon="reset" variant="primary" className="inline-button" href={`/applications${listParamsToQuery(params)}`}>Try again</ButtonLink>}
          description="Your applications couldn’t be loaded right now. Nothing has been changed."
          title="Applications could not be loaded"
        />
      ) : result.data.total === 0 && !filtered ? (
        <div className="surface">
          <EmptyState
            action={addAction}
            description="Add a role you’re considering or one you’ve already applied for to start tracking it."
            headingLevel={2}
            title="No applications yet"
          />
        </div>
      ) : result.data.rows.length === 0 ? (
        <div className="surface">
          <EmptyState
            action={<ButtonLink icon="reset" href="/applications">Clear filters</ButtonLink>}
            description={result.data.total > 0 ? 'This page is past the end of the results.' : 'No applications match your search or filters.'}
            headingLevel={2}
            title="No matching applications"
          />
        </div>
      ) : (
        <section aria-labelledby="results-heading">
          <h2 className="sr-only" id="results-heading">Results</h2>
          <p aria-live="polite" className="mb-3 text-sm text-muted-foreground">
            Showing {(result.data.page - 1) * APPLICATIONS_PAGE_SIZE + 1}–{(result.data.page - 1) * APPLICATIONS_PAGE_SIZE + result.data.rows.length} of {result.data.total}{' '}
            {result.data.total === 1 ? 'application' : 'applications'}. Dates in {timeZoneLabel(profile.timezone)}.
          </p>

          {/* Wide screens: table. */}
          <div className="surface hidden md:block">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">Applications, sorted by {listSortLabels[params.sort].toLowerCase()}</caption>
              <thead>
                <tr className="border-b border-border text-sm text-muted-foreground">
                  <th className="p-3 font-semibold" scope="col">Role</th>
                  <th className="p-3 font-semibold" scope="col">Company</th>
                  <th className="p-3 font-semibold" scope="col">Status</th>
                  <th className="p-3 font-semibold" scope="col">Applied</th>
                  <th className="p-3 font-semibold" scope="col">Last activity</th>
                </tr>
              </thead>
              <tbody>
                {result.data.rows.map((row) => (
                  <tr className="border-b border-border last:border-b-0" key={row.id}>
                    <td className="p-3 font-semibold wrap-anywhere">
                      <Link className="hover:underline" href={`/applications/${row.id}`}>{row.roleTitle}</Link>
                      <TagBadges tags={row.tags} applicationId={row.id} />
                    </td>
                    <td className="p-3 wrap-anywhere">{companyLabel(row)}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={row.status} />
                        {row.priority ? <PriorityBadge priority={row.priority} /> : null}
                      </div>
                    </td>
                    <td className="p-3 text-sm">{row.appliedAt ? formatDate(row.appliedAt, profile.timezone) : <span className="text-muted-foreground">Not applied</span>}</td>
                    <td className="p-3 text-sm">{formatDate(row.lastActivityAt, profile.timezone)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Narrow screens: stacked cards, no horizontal scrolling. */}
          <ul className="m-0 grid list-none gap-3 p-0 md:hidden">
            {result.data.rows.map((row) => (
              <li className="surface grid gap-2 p-4" key={row.id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="m-0 text-base wrap-anywhere">
                      <Link className="hover:underline" href={`/applications/${row.id}`}>{row.roleTitle}</Link>
                    </h3>
                    <p className="m-0 text-muted-foreground wrap-anywhere">{companyLabel(row)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={row.status} />
                    {row.priority ? <PriorityBadge priority={row.priority} /> : null}
                  </div>
                </div>
                <TagBadges tags={row.tags} applicationId={row.id} />
                <dl className="m-0 grid grid-cols-2 gap-2 text-sm">
                  <div><dt className="text-muted-foreground">Applied</dt><dd className="m-0">{row.appliedAt ? formatDate(row.appliedAt, profile.timezone) : 'Not applied'}</dd></div>
                  <div><dt className="text-muted-foreground">Last activity</dt><dd className="m-0">{formatDate(row.lastActivityAt, profile.timezone)}</dd></div>
                </dl>
              </li>
            ))}
          </ul>

          <Pagination
            hrefForPage={(page) => `/applications${listParamsToQuery({ ...params, page })}`}
            label="Applications pages"
            page={result.data.page}
            pageCount={result.data.pageCount}
          />
        </section>
      )}
    </WorkspacePage>
  );
}
