'use server';

import { redirect } from 'next/navigation';
import { passwordErrorMessage } from '@/features/profile/password-errors';
import { createClient } from '@/lib/supabase/server';

export type AuthActionState = {
  email?: string;
  error?: string;
  confirmationPending?: boolean;
  fieldErrors?: {
    email?: string;
    password?: string;
    confirmPassword?: string;
  };
};

function readCredentials(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const fieldErrors: NonNullable<AuthActionState['fieldErrors']> = {};

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    fieldErrors.email = 'Enter a valid email address.';
  }
  if (!password) {
    fieldErrors.password = 'Enter your password.';
  }

  return { email, password, fieldErrors };
}

function getSafeNextPath(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return '/';
  }
  return value;
}

function getSiteOrigin() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
    ?? (process.env.NODE_ENV === 'development' ? 'http://127.0.0.1:3000' : undefined);
  if (!siteUrl) {
    throw new Error('NEXT_PUBLIC_SITE_URL is not configured.');
  }

  const parsedUrl = new URL(siteUrl);
  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    throw new Error('NEXT_PUBLIC_SITE_URL must use HTTP or HTTPS.');
  }

  return parsedUrl.origin;
}

export async function signInAction(_previousState: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const { email, password, fieldErrors } = readCredentials(formData);
  if (Object.keys(fieldErrors).length > 0) {
    return { email, fieldErrors };
  }

  let supabase: Awaited<ReturnType<typeof createClient>>;
  try {
    supabase = await createClient();
  } catch {
    return { email, error: 'Sign-in is temporarily unavailable. Check the app configuration and try again.' };
  }

  let error: { message: string } | null = null;
  try {
    ({ error } = await supabase.auth.signInWithPassword({ email, password }));
  } catch {
    return { email, error: 'Sign-in is temporarily unavailable. Please try again.' };
  }
  if (error) {
    return { email, error: 'We could not sign you in with those details. Check your email and password, then try again.' };
  }

  redirect(getSafeNextPath(formData.get('next')));
}

export async function signUpAction(_previousState: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const { email, password, fieldErrors } = readCredentials(formData);
  const confirmPassword = String(formData.get('confirmPassword') ?? '');
  if (password && password !== confirmPassword) {
    fieldErrors.confirmPassword = 'Passwords do not match.';
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { email, fieldErrors };
  }

  let supabase: Awaited<ReturnType<typeof createClient>>;
  let emailRedirectTo: string;
  try {
    supabase = await createClient();
    emailRedirectTo = `${getSiteOrigin()}/auth/callback`;
  } catch {
    return { email, error: 'Registration is temporarily unavailable. Check the app configuration and try again.' };
  }

  let data: Awaited<ReturnType<typeof supabase.auth.signUp>>['data'];
  let error: Awaited<ReturnType<typeof supabase.auth.signUp>>['error'];
  try {
    ({ data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo },
    }));
  } catch {
    return { email, error: 'Registration is temporarily unavailable. Please try again.' };
  }

  if (error) {
    return { email, error: 'We could not create your account. Check your details and try again.' };
  }

  if (data.session) {
    redirect('/');
  }

  return { email, confirmationPending: true };
}

export async function signOutAction() {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) redirect('/?authError=signout');
  } catch {
    redirect('/?authError=signout');
  }
  redirect('/sign-in?message=signed-out');
}

export type PasswordResetState = {
  email?: string;
  sent?: boolean;
  error?: string;
  fieldErrors?: { email?: string; password?: string; confirmPassword?: string };
};

/**
 * Sends a reset link. The response is identical whether or not the email is registered,
 * so this form cannot be used to discover accounts.
 */
export async function requestPasswordResetAction(_state: PasswordResetState, formData: FormData): Promise<PasswordResetState> {
  const email = String(formData.get('email') ?? '').trim();
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return { email, fieldErrors: { email: 'Enter a valid email address.' } };
  }

  try {
    const supabase = await createClient();
    const redirectTo = `${getSiteOrigin()}/auth/callback?next=/reset-password`;
    // Account-specific errors are ignored so the response never reveals whether the email exists.
    // Rate limiting applies to every address, so reporting it reveals nothing.
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error?.status === 429) return { email, error: 'Too many reset requests. Wait a few minutes, then try again.' };
  } catch {
    return { email, error: 'Password reset is temporarily unavailable. Please try again.' };
  }
  return { email, sent: true };
}

export async function resetPasswordAction(_state: PasswordResetState, formData: FormData): Promise<PasswordResetState> {
  const password = String(formData.get('password') ?? '');
  const confirmPassword = String(formData.get('confirmPassword') ?? '');
  if (!password) return { fieldErrors: { password: 'Enter a new password.' } };
  if (password !== confirmPassword) return { fieldErrors: { confirmPassword: 'Passwords do not match.' } };

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: 'This reset link has expired. Request a new one.' };
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { error: passwordErrorMessage(error.code) };
  } catch {
    return { error: passwordErrorMessage(undefined) };
  }
  redirect('/?notice=password-reset');
}
