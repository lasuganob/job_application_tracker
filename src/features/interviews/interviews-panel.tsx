'use client';

import { useCallback, useState } from 'react';
import { InterviewDialog, type InterviewFormValues } from './interview-dialog';

export type InterviewView = {
  id: string;
  title: string;
  outcomeLabel: string;
  when: string | null;
  interviewerName: string | null;
  meetingUrl: string | null;
  location: string | null;
  notes: string | null;
  formValues: InterviewFormValues;
};

export function InterviewsPanel({
  applicationId,
  interviews,
  timeZone,
}: {
  applicationId: string;
  interviews: InterviewView[];
  timeZone: string;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const onSaved = useCallback((message: string) => setNotice(message), []);

  return (
    <div className="grid gap-4">
      <p aria-live="polite" className={notice ? 'form-message form-success m-0' : 'sr-only'} role="status">{notice ?? ''}</p>
      {interviews.length === 0 ? (
        <p className="m-0 text-muted-foreground">No interviews recorded for this application yet.</p>
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0">
          {interviews.map((interview) => (
            <li className="grid gap-2 border-t border-border pt-3" key={interview.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="m-0 text-base wrap-anywhere">{interview.title}</h3>
                  <p className="m-0 text-sm text-muted-foreground">
                    {interview.outcomeLabel} · {interview.when ?? 'Time not set'}
                  </p>
                </div>
                <InterviewDialog
                  applicationId={applicationId}
                  initial={interview.formValues}
                  interviewId={interview.id}
                  onSaved={onSaved}
                  timeZone={timeZone}
                  triggerLabel="Edit"
                />
              </div>
              <dl className="m-0 grid gap-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-4">
                {interview.interviewerName ? <><dt className="text-muted-foreground">Interviewer</dt><dd className="m-0 wrap-anywhere">{interview.interviewerName}</dd></> : null}
                {interview.meetingUrl ? (
                  <>
                    <dt className="text-muted-foreground">Meeting link</dt>
                    <dd className="m-0 wrap-anywhere">
                      <a className="text-primary underline" href={interview.meetingUrl} rel="noopener noreferrer" target="_blank">
                        {interview.meetingUrl}<span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </dd>
                  </>
                ) : null}
                {interview.location ? <><dt className="text-muted-foreground">Location</dt><dd className="m-0 wrap-anywhere">{interview.location}</dd></> : null}
                {interview.notes ? <><dt className="text-muted-foreground">Notes</dt><dd className="m-0 whitespace-pre-wrap wrap-anywhere">{interview.notes}</dd></> : null}
              </dl>
            </li>
          ))}
        </ul>
      )}
      <div>
        <InterviewDialog applicationId={applicationId} onSaved={onSaved} timeZone={timeZone} triggerLabel="Add interview" />
      </div>
    </div>
  );
}
