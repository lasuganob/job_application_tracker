import { applicationStatusLabels } from './application-status';
import type { DuplicateMatch } from '@/services/application-service';

/** Lists potential duplicates. Links open in a new tab so the user's entered data is kept. */
export function DuplicateWarning({ matches, timeZoneFormat }: { matches: DuplicateMatch[]; timeZoneFormat: (iso: string) => string }) {
  return (
    <div className="form-message form-warning grid gap-2" role="alert">
      <p className="m-0 font-semibold">
        You may already be tracking this role.
      </p>
      <p className="m-0">
        {matches.length === 1 ? 'This active application' : `These ${matches.length} active applications`} for the same
        company and role {matches.length === 1 ? 'was' : 'were'} added in the last 30 days:
      </p>
      <ul className="m-0 grid gap-1 pl-5">
        {matches.map((match) => (
          <li className="list-disc" key={match.id}>
            <a className="font-semibold underline" href={`/applications/${match.id}`} rel="noopener noreferrer" target="_blank">
              {match.roleTitle} at {match.companyName}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            {' '}— {applicationStatusLabels[match.status]}, added {timeZoneFormat(match.createdAt)}
          </li>
        ))}
      </ul>
      <p className="m-0">Review the existing record, or confirm below to add this one anyway.</p>
    </div>
  );
}
