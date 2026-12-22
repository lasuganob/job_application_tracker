import Link from 'next/link';
import { notFound } from 'next/navigation';
import { WorkspacePage } from '@/components/layout/workspace-page';
import { Button, ButtonLink } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { PriorityBadge } from '@/features/applications/priority-badge';
import { StatusBadge } from '@/features/applications/status-badge';
import { deleteCompanyAction } from '@/features/companies/actions';
import { CompanyLogo } from '@/features/companies/company-logo';
import { CompanyLogoForm } from '@/features/companies/company-logo-form';
import { formatDate, timeZoneLabel } from '@/lib/utils/dates';
import { getCompany } from '@/services/company-service';
import { getViewerProfile, requireViewer } from '@/services/current-user';

const notices: Record<string, string> = {
  created: 'Company added.',
  updated: 'Changes saved.',
};

function ExternalLink({ href }: { href: string }) {
  return (
    <a className="text-primary underline" href={href} rel="noopener noreferrer" target="_blank">
      {href}<span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export default async function CompanyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const viewer = await requireViewer();
  const [result, profile] = await Promise.all([getCompany(viewer, id), getViewerProfile()]);
  if (!result.ok) {
    if (result.error === 'not-found') notFound();
    throw new Error('Company could not be loaded.');
  }

  const company = result.data;
  const tz = profile.timezone;
  const notice = query.notice ? notices[query.notice] : undefined;
  const count = company.applications.length;
  const notSet = <span className="text-muted-foreground">Not set</span>;

  return (
    <WorkspacePage
      actions={<ButtonLink icon="edit" href={`/companies/${company.id}/edit`}>Edit details</ButtonLink>}
      eyebrow="Company"
      title={company.name}
    >
      {notice ? <p className="form-message form-success mb-5" role="status">{notice}</p> : null}

      <div className="grid gap-5">
        <section aria-labelledby="details-heading" className="surface grid gap-4 p-5">
          <div className="flex items-center gap-3">
            <CompanyLogo name={company.name} size="lg" url={company.logoUrl} />
            <h2 className="m-0 text-xl" id="details-heading">Details</h2>
          </div>
          <dl className="m-0 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted-foreground">Website</dt>
              <dd className="m-0 mt-1 wrap-anywhere">{company.websiteUrl ? <ExternalLink href={company.websiteUrl} /> : notSet}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">LinkedIn page</dt>
              <dd className="m-0 mt-1 wrap-anywhere">{company.linkedinUrl ? <ExternalLink href={company.linkedinUrl} /> : notSet}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Industry</dt>
              <dd className="m-0 mt-1 wrap-anywhere">{company.industry ?? notSet}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Location</dt>
              <dd className="m-0 mt-1 wrap-anywhere">{company.location ?? notSet}</dd>
            </div>
          </dl>
          {company.summary ? (
            <div className="grid gap-1 border-t border-border pt-3">
              <h3 className="m-0 text-sm font-semibold text-muted-foreground">Background summary</h3>
              <p className="m-0 whitespace-pre-wrap wrap-anywhere">{company.summary}</p>
            </div>
          ) : null}
        </section>

        <section aria-labelledby="logo-heading" className="surface grid max-w-2xl gap-3 p-5">
          <h2 className="m-0 text-xl" id="logo-heading">Logo</h2>
          <CompanyLogoForm companyId={company.id} companyName={company.name} hasLogo={company.hasLogo} />
        </section>

        <section aria-labelledby="applications-heading" className="surface grid gap-3 p-5">
          <h2 className="m-0 text-xl" id="applications-heading">Applications</h2>
          {count === 0 ? (
            <div className="grid gap-3">
              <p className="m-0 text-muted-foreground">No applications at this company yet.</p>
              <div><ButtonLink icon="add" href="/applications/new">Add application</ButtonLink></div>
            </div>
          ) : (
            <>
              <p className="m-0 text-sm text-muted-foreground">Every attempt, newest first. Dates in {timeZoneLabel(tz)}.</p>
              <ul className="m-0 grid list-none gap-0 p-0">
                {company.applications.map((application) => (
                  <li className="flex flex-wrap items-start justify-between gap-2 border-t border-border py-3" key={application.id}>
                    <div className="min-w-0">
                      <Link className="font-semibold wrap-anywhere hover:underline" href={`/applications/${application.id}`}>{application.roleTitle}</Link>
                      <p className="m-0 text-sm text-muted-foreground">Added {formatDate(application.createdAt, tz)}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={application.status} />
                      {application.priority ? <PriorityBadge priority={application.priority} /> : null}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section aria-labelledby="delete-heading" className="surface grid gap-3 p-5">
          <h2 className="m-0 text-xl" id="delete-heading">Delete company</h2>
          {count > 0 ? (
            <>
              <p className="m-0 text-muted-foreground" id="delete-reason">
                Companies with applications can’t be deleted. {count === 1 ? '1 application uses' : `${count} applications use`} this company.
              </p>
              <div><Button icon="delete" aria-describedby="delete-reason" disabled variant="destructive">Delete company</Button></div>
            </>
          ) : (
            <ConfirmDialog
              icon="delete"
              action={deleteCompanyAction}
              confirmLabel="Delete company"
              confirmVariant="destructive"
              description={<p className="m-0">This removes the company and its logo. This can’t be undone.</p>}
              hiddenFields={{ id: company.id }}
              pendingLabel="Deleting…"
              title={`Delete ${company.name}?`}
              triggerLabel="Delete company"
              triggerVariant="destructive"
            />
          )}
        </section>
      </div>
    </WorkspacePage>
  );
}
