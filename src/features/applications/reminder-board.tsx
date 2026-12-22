'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/dialog';
import { changeStatusAction, quickLogActivityAction } from './actions';
import type { ApplicationStatus } from './application-status';
import { StatusBadge } from './status-badge';

export type ReminderView = {
  id: string;
  companyName: string;
  roleTitle: string;
  status: ApplicationStatus;
  sinceLabel: string;
  overdueLabel: string;
  canMarkGhosted: boolean;
};

function ReminderList({
  items,
  kind,
  onDone,
}: {
  items: ReminderView[];
  kind: 'follow-up' | 'stale';
  onDone: (message: string) => void;
}) {
  return (
    <ul className="m-0 grid list-none gap-3 p-0">
      {items.map((item) => (
        <li className="grid gap-3 border-t border-border pt-3" key={item.id}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="m-0 text-base wrap-anywhere">
                <Link className="hover:underline" href={`/applications/${item.id}`}>{item.roleTitle}</Link>
              </h3>
              <p className="m-0 text-muted-foreground wrap-anywhere">{item.companyName}</p>
            </div>
            <StatusBadge status={item.status} />
          </div>
          <p className="m-0 text-sm">
            <span className="font-semibold">{item.overdueLabel}</span> · {item.sinceLabel}
          </p>
          <div className="flex flex-wrap gap-2">
            {kind === 'follow-up' ? (
              <ConfirmDialog
                icon="send"
                action={quickLogActivityAction}
                confirmLabel="Log follow-up"
                description={<p className="m-0">Record that you followed up on {item.roleTitle} at {item.companyName} today? This doesn’t clear the reminder; only an employer response does.</p>}
                hiddenFields={{ applicationId: item.id, type: 'follow_up_sent' }}
                onSuccess={onDone}
                pendingLabel="Logging…"
                title="Log follow-up sent?"
                triggerLabel="Log follow-up sent"
              />
            ) : null}
            <ConfirmDialog
              icon="reply"
              action={quickLogActivityAction}
              confirmLabel="Log response"
              description={<p className="m-0">Record that {item.companyName} responded today?</p>}
              hiddenFields={{ applicationId: item.id, type: 'employer_response' }}
              onSuccess={onDone}
              pendingLabel="Logging…"
              title="Log employer response?"
              triggerLabel="Log employer response"
            />
            {kind === 'stale' && item.canMarkGhosted ? (
              <ConfirmDialog
                icon="status"
                action={changeStatusAction}
                confirmLabel="Mark as Ghosted"
                description={<p className="m-0">Change {item.roleTitle} at {item.companyName} to Ghosted? You can re-apply later; the history is kept.</p>}
                hiddenFields={{ id: item.id, toStatus: 'ghosted' }}
                onSuccess={onDone}
                pendingLabel="Changing…"
                title="Mark as Ghosted?"
                triggerLabel="Mark as Ghosted"
              />
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ReminderSection({
  title,
  description,
  items,
  kind,
}: {
  title: string;
  description: string;
  items: ReminderView[];
  kind: 'follow-up' | 'stale';
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const onDone = useCallback((message: string) => setNotice(message), []);
  const headingId = `${kind}-heading`;

  return (
    <section aria-labelledby={headingId} className="surface grid gap-3 p-5">
      <div>
        <h2 className="m-0 text-xl" id={headingId}>{title} <span className="text-muted-foreground">({items.length})</span></h2>
        <p className="m-0 text-sm text-muted-foreground">{description}</p>
      </div>
      <p aria-live="polite" className={notice ? 'form-message form-success m-0' : 'sr-only'} role="status">{notice ?? ''}</p>
      {items.length === 0
        ? <p className="m-0 text-muted-foreground">{kind === 'follow-up' ? 'No follow-ups are due. You’re up to date.' : 'Nothing has gone quiet for 21 days or more.'}</p>
        : <ReminderList items={items} kind={kind} onDone={onDone} />}
    </section>
  );
}
