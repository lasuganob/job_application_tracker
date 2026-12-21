import { Pagination } from '@/components/ui/pagination';
import { ErrorState } from '@/components/ui/states';
import { InterviewsPanel, type InterviewView } from '@/features/interviews/interviews-panel';
import { interviewOutcomeLabels } from '@/features/interviews/validation';
import { OffersPanel, type OfferView } from '@/features/offers/offers-panel';
import { compensationPeriodLabels, formatMoney } from '@/features/offers/validation';
import { formatDateTime, instantToWallTime, timeZoneLabel } from '@/lib/utils/dates';
import { listActivities } from '@/services/activity-service';
import { getViewerProfile, requireViewer } from '@/services/current-user';
import { listInterviews } from '@/services/interview-service';
import { listOffers, type Offer } from '@/services/offer-service';
import { activityTypeLabels, isManualActivityType } from './activity-types';
import { LogActivityForm } from './log-activity-form';

export async function ActivitySection({ applicationId, page }: { applicationId: string; page: number }) {
  const viewer = await requireViewer();
  const [result, profile] = await Promise.all([listActivities(viewer, applicationId, page), getViewerProfile()]);
  const tz = profile.timezone;

  return (
    <section aria-labelledby="activity-heading" className="surface grid gap-5 p-5">
      <div>
        <h2 className="m-0 text-xl" id="activity-heading">Activity</h2>
        <p className="m-0 text-sm text-muted-foreground">Newest first. Times in {timeZoneLabel(tz)}. Entries can’t be edited or deleted.</p>
      </div>
      <details className="border border-border p-4">
        <summary className="cursor-pointer font-semibold">Log activity</summary>
        <div className="mt-4">
          <LogActivityForm applicationId={applicationId} defaultOccurredAt={instantToWallTime(new Date(), tz)} timeZone={tz} />
        </div>
      </details>
      {!result.ok ? (
        <p className="form-message form-error m-0" role="alert">The activity history couldn’t be loaded. Please refresh the page.</p>
      ) : result.data.rows.length === 0 ? (
        <p className="m-0 text-muted-foreground">{result.data.total > 0 ? 'This page is past the end of the history.' : 'No activity recorded yet.'}</p>
      ) : (
        <>
          <ol className="m-0 grid list-none gap-0 p-0">
            {result.data.rows.map((activity) => (
              <li className="grid gap-1 border-l-2 border-border py-2 pl-4" key={activity.id}>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-semibold">{activityTypeLabels[activity.type]}</span>
                  {!isManualActivityType(activity.type) ? <span className="text-xs text-muted-foreground uppercase">Recorded automatically</span> : null}
                  <time className="text-sm text-muted-foreground" dateTime={activity.occurredAt}>{formatDateTime(activity.occurredAt, tz)}</time>
                </div>
                {activity.description ? <p className="m-0 whitespace-pre-wrap wrap-anywhere">{activity.description}</p> : null}
              </li>
            ))}
          </ol>
          <Pagination
            hrefForPage={(target) => `/applications/${applicationId}?activityPage=${target}#activity-heading`}
            label="Activity pages"
            page={result.data.page}
            pageCount={result.data.pageCount}
          />
        </>
      )}
    </section>
  );
}

export async function InterviewsSection({ applicationId }: { applicationId: string }) {
  const viewer = await requireViewer();
  const [result, profile] = await Promise.all([listInterviews(viewer, applicationId), getViewerProfile()]);
  const tz = profile.timezone;

  if (!result.ok) return <ErrorState title="Interviews could not be loaded" />;

  const interviews: InterviewView[] = result.data.map((interview) => ({
    id: interview.id,
    title: interview.interviewType ?? 'Interview',
    outcomeLabel: interviewOutcomeLabels[interview.outcome],
    when: interview.scheduledAt ? `${formatDateTime(interview.scheduledAt, tz)} (${timeZoneLabel(tz)})` : null,
    interviewerName: interview.interviewerName,
    meetingUrl: interview.meetingUrl,
    location: interview.location,
    notes: interview.notes,
    formValues: {
      interviewType: interview.interviewType ?? '',
      scheduledAt: interview.scheduledAt ? instantToWallTime(new Date(interview.scheduledAt), tz) : '',
      interviewerName: interview.interviewerName ?? '',
      meetingUrl: interview.meetingUrl ?? '',
      location: interview.location ?? '',
      notes: interview.notes ?? '',
      outcome: interview.outcome,
    },
  }));

  return (
    <section aria-labelledby="interviews-heading" className="surface grid gap-4 p-5">
      <div>
        <h2 className="m-0 text-xl" id="interviews-heading">Interviews</h2>
        <p className="m-0 text-sm text-muted-foreground">Adding an interview doesn’t change the application’s status.</p>
      </div>
      <InterviewsPanel applicationId={applicationId} interviews={interviews} timeZone={tz} />
    </section>
  );
}

function toOfferViews(list: Offer[], tz: string): OfferView[] {
  const now = Date.now();
  const money = (amount: number | null, currency: string | null) =>
    amount === null ? 'Not provided' : currency ? formatMoney(amount, currency) : `${amount} (currency not provided)`;
  const when = (iso: string | null) => (iso ? `${formatDateTime(iso, tz)} (${timeZoneLabel(tz)})` : 'Not provided');

  return list.map((offer) => ({
    id: offer.id,
    salary: offer.salaryAmount === null
      ? 'Salary not provided'
      : `${money(offer.salaryAmount, offer.currency)} ${offer.compensationPeriod ? compensationPeriodLabels[offer.compensationPeriod].toLowerCase() : '(pay period not provided)'}`,
    bonus: money(offer.bonusAmount, offer.currency),
    offered: when(offer.offeredAt),
    expires: when(offer.expiresAt),
    expiresInFuture: offer.expiresAt !== null && new Date(offer.expiresAt).getTime() > now,
    decided: offer.decisionAt ? when(offer.decisionAt) : null,
    benefits: offer.benefits,
    notes: offer.notes,
    formValues: {
      salaryAmount: offer.salaryAmount === null ? '' : String(offer.salaryAmount),
      currency: offer.currency ?? '',
      compensationPeriod: offer.compensationPeriod ?? '',
      bonusAmount: offer.bonusAmount === null ? '' : String(offer.bonusAmount),
      benefits: offer.benefits ?? '',
      offeredAt: offer.offeredAt ? instantToWallTime(new Date(offer.offeredAt), tz) : '',
      expiresAt: offer.expiresAt ? instantToWallTime(new Date(offer.expiresAt), tz) : '',
      notes: offer.notes ?? '',
    },
  }));

}

export async function OffersSection({ applicationId }: { applicationId: string }) {
  const viewer = await requireViewer();
  const [result, profile] = await Promise.all([listOffers(viewer, applicationId), getViewerProfile()]);
  const tz = profile.timezone;
  if (!result.ok) return <ErrorState title="Offers could not be loaded" />;

  const offers = toOfferViews(result.data, tz);

  return (
    <section aria-labelledby="offers-heading" className="surface grid gap-4 p-5">
      <div>
        <h2 className="m-0 text-xl" id="offers-heading">Offers</h2>
        <p className="m-0 text-sm text-muted-foreground">Recording an offer doesn’t change the status. Accept or decline using the status actions above.</p>
      </div>
      <OffersPanel applicationId={applicationId} offers={offers} timeZone={tz} />
    </section>
  );
}
