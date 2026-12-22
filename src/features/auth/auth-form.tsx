'use client';

import { Button } from '@/components/ui/button';
import { useActionState } from 'react';
import Link from 'next/link';
import { signInAction, signUpAction, type AuthActionState } from '@/features/auth/actions';

type AuthFormProps = {
  mode: 'sign-in' | 'register';
  nextPath?: string;
};

const initialState: AuthActionState = {};

export function AuthForm({ mode, nextPath }: AuthFormProps) {
  const action = mode === 'sign-in' ? signInAction : signUpAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const isRegistration = mode === 'register';

  return (
    <form action={formAction} className="auth-form" noValidate>
      {nextPath ? <input name="next" type="hidden" value={nextPath} /> : null}
      {state.error ? (
        <p className="form-message form-error" id="form-error" role="alert" tabIndex={-1}>
          {state.error}
        </p>
      ) : null}
      {state.confirmationPending ? (
        <p className="form-message form-success" role="status" aria-live="polite">
          Account created. Check your email for a confirmation link before signing in.
        </p>
      ) : null}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          autoComplete="email"
          autoFocus={Boolean(state.fieldErrors?.email || (!state.fieldErrors?.email && !state.fieldErrors?.password && state.error))}
          id="email"
          name="email"
          required
          type="email"
          defaultValue={state.email ?? ''}
          aria-invalid={Boolean(state.fieldErrors?.email)}
          aria-describedby={state.fieldErrors?.email ? 'email-error' : undefined}
        />
        {state.fieldErrors?.email ? <span className="field-error" id="email-error">{state.fieldErrors.email}</span> : null}
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          autoComplete={isRegistration ? 'new-password' : 'current-password'}
          autoFocus={Boolean(state.fieldErrors?.password && !state.fieldErrors?.email)}
          id="password"
          name="password"
          required
          type="password"
          aria-invalid={Boolean(state.fieldErrors?.password)}
          aria-describedby={state.fieldErrors?.password ? 'password-error' : undefined}
        />
        {state.fieldErrors?.password ? <span className="field-error" id="password-error">{state.fieldErrors.password}</span> : null}
      </div>
      {!isRegistration ? (
        <p className="m-0 text-right text-sm"><Link className="font-semibold text-primary" href="/forgot-password">Forgot password?</Link></p>
      ) : null}
      {isRegistration ? (
        <div className="field">
          <label htmlFor="confirm-password">Confirm password</label>
          <input
            autoComplete="new-password"
            autoFocus={Boolean(state.fieldErrors?.confirmPassword)}
            id="confirm-password"
            name="confirmPassword"
            required
            type="password"
            aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
            aria-describedby={state.fieldErrors?.confirmPassword ? 'confirm-password-error' : undefined}
          />
          {state.fieldErrors?.confirmPassword ? <span className="field-error" id="confirm-password-error">{state.fieldErrors.confirmPassword}</span> : null}
        </div>
      ) : null}
      <Button icon={isRegistration ? 'register' : 'signIn'} className="auth-submit" variant="primary" pending={pending} type="submit">
        {pending ? (isRegistration ? 'Creating account…' : 'Signing in…') : (isRegistration ? 'Create account' : 'Sign in')}
      </Button>
      <p className="auth-switch">
        {isRegistration ? 'Already have an account?' : 'New here?'}{' '}
        <Link href={isRegistration ? '/sign-in' : '/register'}>
          {isRegistration ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </form>
  );
}
