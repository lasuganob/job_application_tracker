'use client';

import { TagPicker } from '@/features/tags/tag-picker';
import type { Tag } from '@/features/tags/validation';
import { ButtonLink } from '@/components/ui/button';
import Link from 'next/link';
import { useActionState, useEffect, useId, useRef, useState } from 'react';
import { InputField, SelectField, TextareaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { formatDate } from '@/lib/utils/dates';
import type { ApplicationResume } from '@/services/application-service';
import type { SelectableResume } from '@/services/resume-service';
import {
  createApplicationAction,
  updateApplicationAction,
  type ApplicationFormState,
  type ApplicationFormValues,
} from './actions';
import {
  applicationPriorities,
  applicationPriorityLabels,
  applicationSourceLabels,
  applicationSources,
} from './application-details';
import { applicationStatusLabels, startingStatuses } from './application-status';
import { DuplicateWarning } from './duplicate-warning';
import { COMPANY_NAME_MAX, JOB_URL_MAX, NOTES_MAX, ROLE_TITLE_MAX } from './validation';

const idleState: ApplicationFormState = { status: 'idle' };

export type ApplicationFormInitial = Omit<ApplicationFormValues, 'status'>;

type ApplicationFormProps = {
  timeZone: string;
  resumes: SelectableResume[];
  companyNames: string[];
  tags: Tag[];
  initialTags?: string[];
} & (
  | { mode: 'create' }
  | { mode: 'edit'; id: string; initial: ApplicationFormInitial; /** The resume saved on the application, which may since have been deleted (D6). */ currentResume: ApplicationResume | null }
);

const emptyInitial: ApplicationFormInitial = { companyName: '', roleTitle: '', source: '', jobUrl: '', priority: '', notes: '', resumeId: '' };

const comparedFields = ['companyName', 'roleTitle', 'source', 'jobUrl', 'priority', 'notes', 'resumeId'] as const;

export function ApplicationForm(props: ApplicationFormProps) {
  const [state, formAction, pending] = useActionState(
    props.mode === 'create' ? createApplicationAction : updateApplicationAction,
    idleState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const companiesListId = useId();
  const [fieldsDirty, setDirty] = useState(false);
  const [tagsDirty, setTagsDirty] = useState(false);
  const dirty = fieldsDirty || tagsDirty;
  // The result the user has edited the form after; a duplicate confirmation only applies to unchanged input.
  const [editedAfter, setEditedAfter] = useState<ApplicationFormState | null>(null);
  const confirmingDuplicate = state.status === 'duplicates' && editedAfter !== state;

  const initial = props.mode === 'edit' ? props.initial : emptyInitial;
  const values = state.values ?? { ...initial, status: 'applied' };
  const cancelHref = props.mode === 'edit' ? `/applications/${props.id}` : '/applications';

  const resumeOptions = [
    { value: '', label: 'None' },
    ...props.resumes.map((resume) => ({ value: resume.id, label: `${resume.fileName} · ${formatDate(resume.createdAt, props.timeZone)}` })),
  ];
  // Keep a deleted (or otherwise unlisted) current resume selectable so saving other fields keeps it.
  const current = props.mode === 'edit' ? props.currentResume : null;
  if (current && !props.resumes.some((resume) => resume.id === current.id)) {
    resumeOptions.splice(1, 0, { value: current.id, label: current.deleted ? `${current.fileName} (deleted)` : current.fileName });
  }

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
        setDirty(comparedFields.some((field) => data.get(field) !== initial[field]));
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
        description="Matches an existing company, or adds a new one."
        error={state.fieldErrors?.companyName}
        id="companyName"
        label="Company"
        list={props.companyNames.length > 0 ? companiesListId : undefined}
        maxLength={COMPANY_NAME_MAX}
        name="companyName"
        required
      />
      {props.companyNames.length > 0 ? (
        <datalist id={companiesListId}>
          {props.companyNames.map((name) => <option key={name} value={name} />)}
        </datalist>
      ) : null}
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
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          defaultValue={values.source}
          error={state.fieldErrors?.source}
          id="source"
          label="Source"
          name="source"
          options={[{ value: '', label: 'Not set' }, ...applicationSources.map((source) => ({ value: source, label: applicationSourceLabels[source] }))]}
        />
        <SelectField
          defaultValue={values.priority}
          error={state.fieldErrors?.priority}
          id="priority"
          label="Priority"
          name="priority"
          options={[{ value: '', label: 'Not set' }, ...applicationPriorities.map((priority) => ({ value: priority, label: applicationPriorityLabels[priority] }))]}
        />
      </div>
      <InputField
        autoComplete="url"
        defaultValue={values.jobUrl}
        description="Full link, starting with https://"
        error={state.fieldErrors?.jobUrl}
        id="jobUrl"
        inputMode="url"
        label="Job posting link"
        maxLength={JOB_URL_MAX}
        name="jobUrl"
        type="url"
      />
      <div className="grid gap-1">
        <SelectField
          defaultValue={values.resumeId}
          error={state.fieldErrors?.resumeId}
          id="resumeId"
          label="Resume"
          name="resumeId"
          options={resumeOptions}
        />
        <p className="m-0 text-sm text-muted-foreground">
          Not in the list?{' '}
          <Link className="font-semibold text-primary underline" href="/resumes">Upload a resume</Link>
          {' '}on the Resumes page first. Leaving this form discards what you’ve entered.
        </p>
      </div>
      <TagPicker tags={props.tags} initial={props.initialTags ?? []} onSelection={ids => {
        setEditedAfter(state);
        const previous = props.initialTags ?? [];
        setTagsDirty(props.mode === 'edit' && (previous.length !== ids.length || ids.some(id => !previous.includes(id))));
      }} />
      {state.fieldErrors?.tagIds && <p role="alert" tabIndex={-1} data-form-feedback className="form-message form-error">{state.fieldErrors.tagIds}</p>}
      <TextareaField
        defaultValue={values.notes}
        error={state.fieldErrors?.notes}
        id="notes"
        label="Notes"
        maxLength={NOTES_MAX}
        name="notes"
        rows={5}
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
          <SubmitButton icon="add" name="confirmDuplicate" pendingLabel="Saving…" value="yes">Create anyway</SubmitButton>
        ) : (
          <SubmitButton icon={props.mode === 'create' ? 'add' : 'save'} pendingLabel="Saving…">{props.mode === 'create' ? 'Add application' : 'Save changes'}</SubmitButton>
        )}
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
