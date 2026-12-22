'use client';

import { useActionState, useEffect, useRef } from 'react';
import { InputField, SelectField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { changePasswordAction, updateProfileAction, type AccountFormState } from './actions';
import { FULL_NAME_MAX } from './validation';

const idleState: AccountFormState = { status: 'idle' };

function useFocusFeedback(state: AccountFormState) {
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === 'error') formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-form-feedback]')?.focus();
  }, [state]);
  return formRef;
}

function Feedback({ state }: { state: AccountFormState }) {
  return (
    <>
      {state.formError ? <p className="form-message form-error m-0" data-form-feedback role="alert" tabIndex={-1}>{state.formError}</p> : null}
      <p aria-live="polite" className={state.status === 'success' ? 'form-message form-success m-0' : 'sr-only'} role="status">
        {state.status === 'success' ? state.message : ''}
      </p>
    </>
  );
}

export function ProfileForm({
  email,
  fullName,
  timezone,
  timezones,
}: {
  email: string;
  fullName: string;
  timezone: string;
  timezones: string[];
}) {
  const [state, formAction] = useActionState(updateProfileAction, idleState);
  const formRef = useFocusFeedback(state);
  const values = state.values ?? { fullName, timezone };

  return (
    <form action={formAction} className="grid gap-4" noValidate ref={formRef}>
      <Feedback state={state} />
      <div className="field">
        <span className="text-[0.9rem] font-[650]" id="email-label">Email</span>
        <p aria-labelledby="email-label" className="m-0 wrap-anywhere">{email}</p>
      </div>
      <InputField
        autoComplete="name"
        defaultValue={values.fullName}
        description="Shown in the sidebar. Leave blank to show your email."
        error={state.fieldErrors?.fullName}
        id="fullName"
        label="Name"
        maxLength={FULL_NAME_MAX}
        name="fullName"
      />
      <SelectField
        defaultValue={values.timezone}
        description="Used for all dates and times, and for counting follow-up and inactivity days. Changing it can change which applications are due."
        error={state.fieldErrors?.timezone}
        id="timezone"
        label="Timezone"
        name="timezone"
        options={timezones.map((zone) => ({ value: zone, label: zone.replaceAll('_', ' ') }))}
        required
      />
      <div><SubmitButton icon="save" pendingLabel="Saving…">Save profile</SubmitButton></div>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, formAction] = useActionState(changePasswordAction, idleState);
  const formRef = useFocusFeedback(state);

  return (
    <form action={formAction} className="grid gap-4" key={state.status === 'success' ? state.message : 'form'} noValidate ref={formRef}>
      <Feedback state={state} />
      <InputField autoComplete="new-password" error={state.fieldErrors?.password} id="new-password" label="New password" name="password" required type="password" />
      <InputField autoComplete="new-password" error={state.fieldErrors?.confirmPassword} id="confirm-new-password" label="Confirm new password" name="confirmPassword" required type="password" />
      <div><SubmitButton icon="password" pendingLabel="Changing…">Change password</SubmitButton></div>
    </form>
  );
}
