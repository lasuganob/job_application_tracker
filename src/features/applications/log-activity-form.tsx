'use client';

import { useActionState, useEffect, useRef } from 'react';
import { InputField, SelectField, TextareaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { timeZoneLabel } from '@/lib/utils/dates';
import { logActivityAction, type ActivityFormState } from './actions';
import { activityTypeLabels, manualActivityTypes } from './activity-types';
import { ACTIVITY_DESCRIPTION_MAX } from './activity-validation';

const idleState: ActivityFormState = { status: 'idle' };

export function LogActivityForm({
  applicationId,
  timeZone,
  defaultOccurredAt,
}: {
  applicationId: string;
  timeZone: string;
  defaultOccurredAt: string;
}) {
  const [state, formAction] = useActionState(logActivityAction, idleState);
  const formRef = useRef<HTMLFormElement>(null);
  const values = state.status === 'error' && state.values ? state.values : { type: 'employer_response', description: '', occurredAt: defaultOccurredAt };

  useEffect(() => {
    if (state.status !== 'error') return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-form-feedback]')?.focus();
  }, [state]);

  return (
    <form action={formAction} className="grid gap-4" noValidate ref={formRef}>
      <input name="applicationId" type="hidden" value={applicationId} />
      {state.formError ? <p className="form-message form-error m-0" data-form-feedback role="alert" tabIndex={-1}>{state.formError}</p> : null}
      <p aria-live="polite" className={state.status === 'success' ? 'form-message form-success m-0' : 'sr-only'} role="status">
        {state.status === 'success' ? state.message : ''}
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <SelectField
          defaultValue={values.type}
          error={state.fieldErrors?.type}
          id="activity-type"
          key={`type-${state.status}`}
          label="Type"
          name="type"
          options={manualActivityTypes.map((type) => ({ value: type, label: activityTypeLabels[type] }))}
          required
        />
        <InputField
          defaultValue={values.occurredAt}
          description={`Time in ${timeZoneLabel(timeZone)}. Past times are fine.`}
          error={state.fieldErrors?.occurredAt}
          id="activity-occurred-at"
          key={`time-${state.status}`}
          label="When it happened"
          name="occurredAt"
          required
          type="datetime-local"
        />
      </div>
      <TextareaField
        defaultValue={values.description}
        error={state.fieldErrors?.description}
        id="activity-description"
        key={`description-${state.status}`}
        label="Details"
        maxLength={ACTIVITY_DESCRIPTION_MAX}
        name="description"
      />
      <div>
        <SubmitButton icon="activity" pendingLabel="Logging…">Log activity</SubmitButton>
      </div>
    </form>
  );
}
