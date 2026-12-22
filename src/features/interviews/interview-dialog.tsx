'use client';

import { useActionState, useEffect, useRef } from 'react';
import { Dialog, DialogCloseButton } from '@/components/ui/dialog';
import { InputField, SelectField, TextareaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { timeZoneLabel } from '@/lib/utils/dates';
import { saveInterviewAction, type InterviewFormState } from './actions';
import { INTERVIEW_LIMITS, interviewOutcomeLabels, interviewOutcomes } from './validation';

const idleState: InterviewFormState = { status: 'idle' };

export type InterviewFormValues = {
  interviewType: string;
  scheduledAt: string;
  interviewerName: string;
  meetingUrl: string;
  location: string;
  notes: string;
  outcome: string;
};

const emptyValues: InterviewFormValues = {
  interviewType: '', scheduledAt: '', interviewerName: '', meetingUrl: '', location: '', notes: '', outcome: 'scheduled',
};

/** Add or edit an interview in a modal dialog. Closes and announces only after the server confirms. */
export function InterviewDialog({
  applicationId,
  interviewId,
  initial,
  timeZone,
  triggerLabel,
  onSaved,
}: {
  applicationId: string;
  interviewId?: string;
  initial?: InterviewFormValues;
  timeZone: string;
  triggerLabel: string;
  onSaved: (message: string) => void;
}) {
  const [state, formAction] = useActionState(saveInterviewAction, idleState);
  const formRef = useRef<HTMLFormElement>(null);
  const editing = Boolean(interviewId);
  const values = { ...emptyValues, ...initial, ...(state.status === 'error' ? state.values : {}) };
  const formKey = state.successId ?? 0;

  useEffect(() => {
    if (state.status === 'success' && state.message) {
      formRef.current?.closest('dialog')?.close();
      onSaved(state.message);
    } else if (state.status === 'error') {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-form-feedback]')?.focus();
    }
  }, [state, onSaved]);

  const id = (name: string) => `${interviewId ?? 'new'}-${name}`;

  return (
    <Dialog icon={editing ? 'edit' : 'interview'} title={editing ? 'Edit interview' : 'Add interview'} triggerLabel={triggerLabel} triggerVariant={editing ? 'secondary' : 'primary'}>
      <form action={formAction} className="grid gap-4" key={formKey} noValidate ref={formRef}>
        <input name="applicationId" type="hidden" value={applicationId} />
        {interviewId ? <input name="interviewId" type="hidden" value={interviewId} /> : null}
        {state.formError ? <p className="form-message form-error m-0" data-form-feedback role="alert" tabIndex={-1}>{state.formError}</p> : null}
        <InputField defaultValue={values.interviewType} description="For example: Phone screen, Technical, Final round." error={state.fieldErrors?.interviewType} id={id('type')} label="Interview type" maxLength={INTERVIEW_LIMITS.type} name="interviewType" />
        <InputField defaultValue={values.scheduledAt} description={`Time in ${timeZoneLabel(timeZone)}.`} error={state.fieldErrors?.scheduledAt} id={id('scheduled')} label="Date and time" name="scheduledAt" type="datetime-local" />
        <InputField autoComplete="off" defaultValue={values.interviewerName} error={state.fieldErrors?.interviewerName} id={id('interviewer')} label="Interviewer" maxLength={INTERVIEW_LIMITS.interviewer} name="interviewerName" />
        <InputField defaultValue={values.meetingUrl} error={state.fieldErrors?.meetingUrl} id={id('url')} inputMode="url" label="Meeting link" maxLength={INTERVIEW_LIMITS.url} name="meetingUrl" type="url" />
        <InputField defaultValue={values.location} error={state.fieldErrors?.location} id={id('location')} label="Location" maxLength={INTERVIEW_LIMITS.location} name="location" />
        {editing ? (
          <SelectField
            defaultValue={values.outcome}
            description="Marking it completed adds an entry to the activity history."
            error={state.fieldErrors?.outcome}
            id={id('outcome')}
            label="Outcome"
            name="outcome"
            options={interviewOutcomes.map((outcome) => ({ value: outcome, label: interviewOutcomeLabels[outcome] }))}
            required
          />
        ) : null}
        <TextareaField defaultValue={values.notes} error={state.fieldErrors?.notes} id={id('notes')} label="Notes" maxLength={INTERVIEW_LIMITS.notes} name="notes" />
        <div className="flex flex-wrap justify-end gap-2">
          <DialogCloseButton>Cancel</DialogCloseButton>
          <SubmitButton icon={editing ? 'save' : 'interview'} pendingLabel="Saving…">{editing ? 'Save interview' : 'Add interview'}</SubmitButton>
        </div>
      </form>
    </Dialog>
  );
}
