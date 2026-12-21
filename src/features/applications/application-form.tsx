'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { InputField, SelectField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { formatDate } from '@/lib/utils/dates';
import {
  createApplicationAction,
  updateApplicationAction,
  type ApplicationFormState,
} from './actions';
import { applicationStatusLabels, startingStatuses } from './application-status';
import { DuplicateWarning } from './duplicate-warning';
import { COMPANY_NAME_MAX, ROLE_TITLE_MAX } from './validation';

const idleState: ApplicationFormState = { status: 'idle' };

type ApplicationFormProps =
  | { mode: 'create'; timeZone: string }
  | { mode: 'edit'; timeZone: string; id: string; initial: { companyName: string; roleTitle: string } };

export function ApplicationForm(props: ApplicationFormProps) {
  const [state, formAction, pending] = useActionState(
    props.mode === 'create' ? createApplicationAction : updateApplicationAction,
    idleState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const [dirty, setDirty] = useState(false);
  // The result the user has edited the form after; a duplicate confirmation only applies to unchanged input.
  const [editedAfter, setEditedAfter] = useState<ApplicationFormState | null>(null);
  const confirmingDuplicate = state.status === 'duplicates' && editedAfter !== state;

  const initial = props.mode === 'edit' ? props.initial : { companyName: '', roleTitle: '' };
  const values = state.values ?? { ...initial, status: 'applied' };
  const cancelHref = props.mode === 'edit' ? `/applications/${props.id}` : '/applications';

  // After a failed submission, move focus to the first invalid field or the form-level message.
  useEffect(() => {
    if (state.status === 'idle') return;
    const target = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-form-feedback]');
    target?.focus();
  }, [state]);

  // Warn before leaving the page with unsaved edits (reload, close, or external navigation).
  useEffect(() => {
    if (props.mode !== 'edit' || !dirty || pending) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [props.mode, dirty, pending]);

  return (
    <form
      action={formAction}
      className="surface grid max-w-2xl gap-4 p-5"
      noValidate
      onChange={(event) => {
        setEditedAfter(state);
        if (props.mode !== 'edit') return;
        const data = new FormData(event.currentTarget);
        setDirty(data.get('companyName') !== initial.companyName || data.get('roleTitle') !== initial.roleTitle);
      }}
      ref={formRef}
    >
      {props.mode === 'edit' ? <input name="id" type="hidden" value={props.id} /> : null}
      <p className="m-0 text-sm text-muted-foreground">Fields marked <span aria-hidden="true">*</span><span className="sr-only">as required</span> are required.</p>

      {state.formError ? (
        <p className="form-message form-error m-0" data-form-feedback role="alert" tabIndex={-1}>{state.formError}</p>
      ) : null}

      <InputField
        autoComplete="organization"
        defaultValue={values.companyName}
        error={state.fieldErrors?.companyName}
        id="companyName"
        label="Company"
        maxLength={COMPANY_NAME_MAX}
        name="companyName"
        required
      />
      <InputField
        autoComplete="organization-title"
        defaultValue={values.roleTitle}
        error={state.fieldErrors?.roleTitle}
        id="roleTitle"
        label="Role title"
        maxLength={ROLE_TITLE_MAX}
        name="roleTitle"
        required
      />
      {props.mode === 'create' ? (
        <SelectField
          defaultValue={values.status === 'wishlist' ? 'wishlist' : 'applied'}
          description="Choose Applied if you have already submitted the application. Its submission time is recorded as now."
          error={state.fieldErrors?.status}
          id="status"
          label="Starting status"
          name="status"
          options={startingStatuses.map((status) => ({ value: status, label: applicationStatusLabels[status] }))}
          required
        />
      ) : null}

      {confirmingDuplicate && state.duplicates ? (
        <div data-form-feedback tabIndex={-1}>
          <DuplicateWarning matches={state.duplicates} timeZoneFormat={(iso) => formatDate(iso, props.timeZone)} />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {confirmingDuplicate ? (
          <SubmitButton name="confirmDuplicate" pendingLabel="Saving…" value="yes">Create anyway</SubmitButton>
        ) : (
          <SubmitButton pendingLabel="Saving…">{props.mode === 'create' ? 'Add application' : 'Save changes'}</SubmitButton>
        )}
        <Link
          className="secondary-button"
          href={cancelHref}
          onClick={(event) => {
            if (dirty && !window.confirm('Discard your unsaved changes?')) event.preventDefault();
          }}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
