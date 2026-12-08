import { redirect } from 'next/navigation';
import { AuthForm } from '@/features/auth/auth-form';
import { createClient } from '@/lib/supabase/server';

type SignInPageProps = {
  searchParams: Promise<{ next?: string; message?: string }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect('/');

  const message = params.message === 'signed-out'
    ? 'You have been signed out.'
    : params.message === 'callback-error'
      ? 'That confirmation link could not be verified. Request a new link or try signing in.'
      : undefined;

  return (
    <section aria-labelledby="sign-in-title" className="auth-card surface">
      <p className="eyebrow">Welcome back</p>
      <h1 id="sign-in-title">Sign in</h1>
      <p className="auth-description">Pick up where you left off with your job search.</p>
      {message ? <p className="form-message form-success" role="status">{message}</p> : null}
      <AuthForm mode="sign-in" nextPath={params.next} />
      <p className="auth-footnote">Your account is protected by Supabase authentication.</p>
    </section>
  );
}
