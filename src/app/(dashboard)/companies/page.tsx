import { WorkspacePage } from '@/components/layout/workspace-page';
import { Button, ButtonLink } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { CompaniesList } from '@/features/companies/companies-list';
import {
  COMPANIES_PAGE_SIZE,
  companyListParamsToQuery,
  companySortLabels,
  companySorts,
  parseCompanyListParams,
} from '@/features/companies/list-params';
import { listCompanies } from '@/services/company-service';
import { requireViewer } from '@/services/current-user';

const notices: Record<string, string> = {
  deleted: 'Company deleted.',
};

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const params = parseCompanyListParams(raw);
  const viewer = await requireViewer();
  const result = await listCompanies(viewer, params);
  const filtered = params.q !== '';
  const notice = typeof raw.notice === 'string' ? notices[raw.notice] : undefined;
  const addAction = <ButtonLink icon="add" href="/companies/new" variant="primary">Add company</ButtonLink>;

  return (
    <WorkspacePage actions={addAction} description="The companies you’ve applied to or are considering." title="Companies">
      {notice ? <p className="form-message form-success mb-5" role="status">{notice}</p> : null}

      <form action="/companies" className="surface mb-5 grid gap-4 p-4" role="search">
        <div className="grid gap-4 md:grid-cols-[1fr_auto]">
          <div className="field">
            <label htmlFor="q">Search by name</label>
            <input defaultValue={params.q} id="q" maxLength={100} name="q" type="search" />
          </div>
          <div className="field">
            <label htmlFor="sort">Sort by</label>
            <select defaultValue={params.sort} id="sort" name="sort">
              {companySorts.map((sort) => <option key={sort} value={sort}>{companySortLabels[sort]}</option>)}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button icon="search" variant="primary" type="submit">Search</Button>
          {filtered ? <ButtonLink icon="reset" href="/companies">Clear search</ButtonLink> : null}
        </div>
      </form>

      {!result.ok ? (
        <ErrorState
          action={<ButtonLink icon="reset" variant="primary" className="inline-button" href={`/companies${companyListParamsToQuery(params)}`}>Try again</ButtonLink>}
          description="Your companies couldn’t be loaded right now. Nothing has been changed."
          title="Companies could not be loaded"
        />
      ) : result.data.total === 0 && !filtered ? (
        <div className="surface">
          <EmptyState
            action={addAction}
            description="Companies are added automatically when you add an application. You can also add one yourself to keep notes before you apply."
            headingLevel={2}
            title="No companies yet"
          />
        </div>
      ) : result.data.rows.length === 0 ? (
        <div className="surface">
          <EmptyState
            action={<ButtonLink icon="reset" href="/companies">Clear search</ButtonLink>}
            description={result.data.total > 0 ? 'This page is past the end of the results.' : 'No companies match your search.'}
            headingLevel={2}
            title="No matching companies"
          />
        </div>
      ) : (
        <section aria-labelledby="results-heading">
          <h2 className="sr-only" id="results-heading">Results</h2>
          <p aria-live="polite" className="mb-3 text-sm text-muted-foreground">
            Showing {(result.data.page - 1) * COMPANIES_PAGE_SIZE + 1}–{(result.data.page - 1) * COMPANIES_PAGE_SIZE + result.data.rows.length} of {result.data.total}{' '}
            {result.data.total === 1 ? 'company' : 'companies'}.
          </p>
          <CompaniesList caption={`Companies, sorted by ${companySortLabels[params.sort].toLowerCase()}`} companies={result.data.rows} />
          <Pagination
            hrefForPage={(page) => `/companies${companyListParamsToQuery({ ...params, page })}`}
            label="Companies pages"
            page={result.data.page}
            pageCount={result.data.pageCount}
          />
        </section>
      )}
    </WorkspacePage>
  );
}
