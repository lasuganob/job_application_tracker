'use client';

import { ButtonLink } from '@/components/ui/button';
import { useActionState, useEffect, useRef, useState } from 'react';
import { InputField, TextareaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { createCompanyAction, updateCompanyAction, type CompanyFormState, type CompanyFormValues } from './actions';
import { COMPANY_NAME_MAX, COMPANY_URL_MAX, INDUSTRY_MAX, LOCATION_MAX, SUMMARY_MAX } from './validation';

const idleState: CompanyFormState = { status: 'idle' };

const emptyValues: CompanyFormValues = { name: '', websiteUrl: '', linkedinUrl: '', industry: '', location: '', summary: '' };
const fields = Object.keys(emptyValues) as Array<keyof CompanyFormValues>;

type CompanyFormProps =
  | { mode: 'create' }
  | { mode: 'edit'; id: string; initial: CompanyFormValues; applicationCount: number };

export function CompanyForm(props: CompanyFormProps) {
  const [state, formAction, pending] = useActionState(props.mode === 'create' ? createCompanyAction : updateCompanyAction, idleState);
  const formRef = useRef<HTMLFormElement>(null);
  const [dirty, setDirty] = useState(false);

  const initial = props.mode === 'edit' ? props.initial : emptyValues;
  const values = state.values ?? initial;
  const cancelHref = props.mode === 'edit' ? `/companies/${props.id}` : '/companies';

  // After a failed submission, move focus to the first invalid field or the form-level message.
  useEffect(() => {
    if (state.status === 'idle') return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-form-feedback]')?.focus();
  }, [state]);

  // Warn before leaving the page with unsaved edits (reload, close, or external navigation).
  useEffect(() => {
    if (props.mode !== 'edit' || !dirty || pending) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [props.mode, dirty, pending]);

  const renameNote = props.mode === 'edit' && props.applicationCount > 0
    ? `Renaming updates the company name on its ${props.applicationCount === 1 ? 'application' : `${props.applicationCount} applications`}.`
    : undefined;

  return (
    <form
      action={formAction}
      className="surface grid max-w-2xl gap-4 p-5"
      noValidate
      onChange={(event) => {
        if (props.mode !== 'edit') return;
        const data = new FormData(event.currentTarget);
        setDirty(fields.some((field) => data.get(field) !== initial[field]));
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
        defaultValue={values.name}
        description={renameNote}
        error={state.fieldErrors?.name}
        id="name"
        label="Name"
        maxLength={COMPANY_NAME_MAX}
        name="name"
        required
      />
      <InputField
        autoComplete="url"
        defaultValue={values.websiteUrl}
        description="Full link, starting with https://"
        error={state.fieldErrors?.websiteUrl}
        id="websiteUrl"
        inputMode="url"
        label="Website"
        maxLength={COMPANY_URL_MAX}
        name="websiteUrl"
        type="url"
      />
      <InputField
        defaultValue={values.linkedinUrl}
        description="Full link, such as https://www.linkedin.com/company/example"
        error={state.fieldErrors?.linkedinUrl}
        id="linkedinUrl"
        inputMode="url"
        label="LinkedIn page"
        maxLength={COMPANY_URL_MAX}
        name="linkedinUrl"
        type="url"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField
          defaultValue={values.industry}
          error={state.fieldErrors?.industry}
          id="industry"
          label="Industry"
          maxLength={INDUSTRY_MAX}
          name="industry"
        />
        <InputField
          defaultValue={values.location}
          error={state.fieldErrors?.location}
          id="location"
          label="Location"
          maxLength={LOCATION_MAX}
          name="location"
        />
      </div>
      <TextareaField
        defaultValue={values.summary}
        error={state.fieldErrors?.summary}
        id="summary"
        label="Background summary"
        maxLength={SUMMARY_MAX}
        name="summary"
        rows={6}
      />

      <div className="flex flex-wrap gap-2">
        <SubmitButton icon={props.mode === 'create' ? 'add' : 'save'} pendingLabel="Saving…">{props.mode === 'create' ? 'Add company' : 'Save changes'}</SubmitButton>
        <ButtonLink
          icon="close"
          href={cancelHref}
          onClick={(event) => {
            if (dirty && !window.confirm('Discard your unsaved changes?')) event.preventDefault();
          }}
        >
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
