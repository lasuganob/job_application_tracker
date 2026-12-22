'use client';

import { useCallback, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/dialog';
import { changeStatusAction } from './actions';
import { applicationStatusLabels, type ApplicationStatus } from './application-status';

const finalStatuses: readonly ApplicationStatus[] = ['accepted', 'declined'];

/**
 * Offers only the transitions the server will accept. Each needs confirmation; there is no
 * optimistic update, and the success message appears after the server confirms the change.
 */
export function StatusActions({
  applicationId,
  status,
  nextStatuses,
  blockedReason,
}: {
  applicationId: string;
  status: ApplicationStatus;
  nextStatuses: readonly ApplicationStatus[];
  blockedReason?: string;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const showNotice = useCallback((message: string) => setNotice(message), []);
  const from = applicationStatusLabels[status];

  return (
    <div className="grid gap-3">
      <p aria-live="polite" className={notice ? 'form-message form-success m-0' : 'sr-only'} role="status">{notice ?? ''}</p>
      {nextStatuses.length === 0 ? (
        <p className="m-0 text-muted-foreground">No further status changes are defined for {from}.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {nextStatuses.map((to) => {
            const label = applicationStatusLabels[to];
            return (
              <ConfirmDialog
                icon={to === 'archived' ? 'archive' : 'status'}
                action={changeStatusAction}
                confirmLabel={`Change to ${label}`}
                description={
                  <>
                    <p className="m-0">Change the status from {from} to {label}? This is recorded in the activity history.</p>
                    {finalStatuses.includes(to) ? <p className="mb-0">{label} is final: no further status changes are defined after it.</p> : null}
                    {to === 'archived' ? <p className="mb-0">Archiving keeps the record and its history. You can re-apply later.</p> : null}
                  </>
                }
                hiddenFields={{ id: applicationId, toStatus: to }}
                key={to}
                onSuccess={showNotice}
                pendingLabel="Changing…"
                title={`Mark as ${label}?`}
                triggerLabel={to === 'archived' ? 'Archive' : `Mark as ${label}`}
              />
            );
          })}
        </div>
      )}
      {blockedReason ? <p className="m-0 text-sm text-muted-foreground">{blockedReason}</p> : null}
    </div>
  );
}
