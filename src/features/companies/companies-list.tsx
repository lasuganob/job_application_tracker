import Link from 'next/link';
import { StatusBadge } from '@/features/applications/status-badge';
import type { CompanySummary } from '@/services/company-service';
import { CompanyLogo } from './company-logo';

function applicationsLabel(count: number) {
  return count === 1 ? '1 application' : `${count} applications`;
}

const notSet = <span className="text-muted-foreground">Not set</span>;

export function CompaniesList({ companies, caption }: { companies: CompanySummary[]; caption: string }) {
  return (
    <>
      {/* Wide screens: table. */}
      <div className="surface hidden md:block">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-border text-sm text-muted-foreground">
              <th className="p-3 font-semibold" scope="col">Company</th>
              <th className="p-3 font-semibold" scope="col">Industry</th>
              <th className="p-3 font-semibold" scope="col">Location</th>
              <th className="p-3 font-semibold" scope="col">Applications</th>
              <th className="p-3 font-semibold" scope="col">Latest status</th>
            </tr>
          </thead>
          <tbody>
            {companies.map((company) => (
              <tr className="border-b border-border last:border-b-0" key={company.id}>
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <CompanyLogo decorative name={company.name} size="md" url={company.logoUrl} />
                    <Link className="font-semibold wrap-anywhere hover:underline" href={`/companies/${company.id}`}>{company.name}</Link>
                  </div>
                </td>
                <td className="p-3 text-sm wrap-anywhere">{company.industry ?? notSet}</td>
                <td className="p-3 text-sm wrap-anywhere">{company.location ?? notSet}</td>
                <td className="p-3 text-sm">{applicationsLabel(company.applicationCount)}</td>
                <td className="p-3">{company.latestStatus ? <StatusBadge status={company.latestStatus} /> : <span className="text-sm text-muted-foreground">None</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Narrow screens: stacked cards, no horizontal scrolling. */}
      <ul className="m-0 grid list-none gap-3 p-0 md:hidden">
        {companies.map((company) => (
          <li className="surface grid gap-2 p-4" key={company.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <CompanyLogo decorative name={company.name} size="md" url={company.logoUrl} />
                <h3 className="m-0 min-w-0 text-base wrap-anywhere">
                  <Link className="hover:underline" href={`/companies/${company.id}`}>{company.name}</Link>
                </h3>
              </div>
              {company.latestStatus ? <StatusBadge status={company.latestStatus} /> : null}
            </div>
            <dl className="m-0 grid grid-cols-2 gap-2 text-sm">
              <div><dt className="text-muted-foreground">Industry</dt><dd className="m-0 wrap-anywhere">{company.industry ?? 'Not set'}</dd></div>
              <div><dt className="text-muted-foreground">Location</dt><dd className="m-0 wrap-anywhere">{company.location ?? 'Not set'}</dd></div>
              <div><dt className="text-muted-foreground">Applications</dt><dd className="m-0">{applicationsLabel(company.applicationCount)}</dd></div>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
