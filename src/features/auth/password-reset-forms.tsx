'use client';

import { Button, ButtonIcon } from '@/components/ui/button';
import Link from 'next/link';
import { useActionState } from 'react';
import { requestPasswordResetAction, resetPasswordAction, type PasswordResetState } from './actions';

const initialState: PasswordResetState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordResetAction, initialState);

  if (state.sent) {
    return (
      <div className="grid gap-4">
        <p className="form-message form-success m-0" role="status">
          If an account exists for {state.email}, we’ve sent a link to reset its password. Check your email.
        </p>
        <p className="auth-switch"><Link className="inline-flex items-center gap-2" href="/sign-in"><ButtonIcon name="back" />Back to sign in</Link></p>
      </div>
    );
  }

  return (
    <form action={formAction} className="auth-form" noValidate>
      {state.error ? <p className="form-message form-error" role="alert">{state.error}</p> : null}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          aria-describedby={state.fieldErrors?.email ? 'email-error' : undefined}
          aria-invalid={Boolean(state.fieldErrors?.email)}
          autoComplete="email"
          autoFocus={Boolean(state.fieldErrors?.email)}
          defaultValue={state.email ?? ''}
          id="email"
          name="email"
          required
          type="email"
        />
        {state.fieldErrors?.email ? <span className="field-error" id="email-error">{state.fieldErrors.email}</span> : null}
      </div>
      <Button icon="email" className="auth-submit" variant="primary" pending={pending} type="submit">
        {pending ? 'Sending…' : 'Send reset link'}
      </Button>
      <p className="auth-switch"><Link className="inline-flex items-center gap-2" href="/sign-in"><ButtonIcon name="back" />Back to sign in</Link></p>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(resetPasswordAction, initialState);

  return (
    <form action={formAction} className="auth-form" noValidate>
      {state.error ? <p className="form-message form-error" role="alert">{state.error}</p> : null}
      <div className="field">
        <label htmlFor="password">New password</label>
        <input
          aria-describedby={state.fieldErrors?.password ? 'password-error' : undefined}
          aria-invalid={Boolean(state.fieldErrors?.password)}
          autoComplete="new-password"
          autoFocus
          id="password"
          name="password"
          required
          type="password"
        />
        {state.fieldErrors?.password ? <span className="field-error" id="password-error">{state.fieldErrors.password}</span> : null}
      </div>
      <div className="field">
        <label htmlFor="confirm-password">Confirm new password</label>
        <input
          aria-describedby={state.fieldErrors?.confirmPassword ? 'confirm-password-error' : undefined}
          aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
          autoComplete="new-password"
          id="confirm-password"
          name="confirmPassword"
          required
          type="password"
        />
        {state.fieldErrors?.confirmPassword ? <span className="field-error" id="confirm-password-error">{state.fieldErrors.confirmPassword}</span> : null}
      </div>
      <Button icon="password" className="auth-submit" variant="primary" pending={pending} type="submit">
        {pending ? 'Saving…' : 'Set new password'}
      </Button>
    </form>
  );
}
