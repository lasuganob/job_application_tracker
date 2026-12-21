'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef } from 'react';
import { SubmitButton } from '@/components/ui/submit-button';
import { formatDate } from '@/lib/utils/dates';
import { reapplyAction, type ReapplyState } from './actions';
import { DuplicateWarning } from './duplicate-warning';

const idleState: ReapplyState = { status: 'idle' };

export function ReapplyForm({ applicationId, timeZone }: { applicationId: string; timeZone: string }) {
  const [state, formAction] = useActionState(reapplyAction, idleState);
  const feedbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.status !== 'idle') feedbackRef.current?.focus();
  }, [state]);

  return (
    <form action={formAction} className="grid gap-4">
      <input name="id" type="hidden" value={applicationId} />
      <div ref={feedbackRef} tabIndex={-1}>
        {state.formError ? <p className="form-message form-error m-0" role="alert">{state.formError}</p> : null}
        {state.status === 'duplicates' && state.duplicates ? (
          <DuplicateWarning matches={state.duplicates} timeZoneFormat={(iso) => formatDate(iso, timeZone)} />
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {state.status === 'duplicates'
          ? <SubmitButton name="confirmDuplicate" pendingLabel="Re-applying…" value="yes">Re-apply anyway</SubmitButton>
          : <SubmitButton pendingLabel="Re-applying…">Re-apply</SubmitButton>}
        <Link className="secondary-button" href={`/applications/${applicationId}`}>Cancel</Link>
      </div>
    </form>
  );
}
