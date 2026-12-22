'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { InputField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { uploadResumeAction, type ResumeUploadState } from './actions';
import { RESUME_MAX_BYTES } from './validation';

const idleState: ResumeUploadState = { status: 'idle' };

export function ResumeUploadForm() {
  const [state, formAction] = useActionState(uploadResumeAction, idleState);
  const formRef = useRef<HTMLFormElement>(null);
  // Files far over the limit would be refused before reaching the server action, so check the size
  // here first. The server validates again.
  const [sizeError, setSizeError] = useState<string | null>(null);
  const fileError = sizeError ?? state.fieldErrors?.file;

  // After a failed upload, move focus to the invalid field or the form-level message.
  useEffect(() => {
    if (state.status !== 'error' && !sizeError) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-form-feedback]')?.focus();
  }, [state, sizeError]);

  return (
    <form
      action={formAction}
      className="grid gap-4"
      noValidate
      onSubmit={(event) => {
        const input = event.currentTarget.elements.namedItem('file');
        const file = input instanceof HTMLInputElement ? input.files?.[0] : undefined;
        if (file && file.size > RESUME_MAX_BYTES) {
          event.preventDefault();
          setSizeError('Choose a file that is 5 MB or smaller.');
          return;
        }
        setSizeError(null);
      }}
      ref={formRef}
    >
      <p aria-live="polite" className={state.status === 'success' && !sizeError ? 'form-message form-success m-0' : 'sr-only'} role="status">
        {state.status === 'success' && !sizeError ? state.message : ''}
      </p>
      {state.formError ? (
        <p className="form-message form-error m-0" data-form-feedback role="alert" tabIndex={-1}>{state.formError}</p>
      ) : null}
      <InputField
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        description="PDF or Word (.docx), up to 5 MB."
        error={fileError}
        id="resume-file"
        label="Resume file"
        name="file"
        required
        type="file"
      />
      <div>
        <SubmitButton icon="upload" pendingLabel="Uploading…">Upload resume</SubmitButton>
      </div>
    </form>
  );
}
