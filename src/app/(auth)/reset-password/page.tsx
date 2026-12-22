import { ButtonLink } from '@/components/ui/button';
import { ResetPasswordForm } from '@/features/auth/password-reset-forms';
import { createClient } from '@/lib/supabase/server';

export default async function ResetPasswordPage() {
  // The reset email link signs the user in through /auth/callback before landing here.
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <section aria-labelledby="reset-title" className="auth-card surface">
      <p className="eyebrow">Account help</p>
      <h1 id="reset-title">Choose a new password</h1>
      {user ? (
        <>
          <p className="auth-description">Enter a new password for your account.</p>
          <ResetPasswordForm />
        </>
      ) : (
        <>
          <p className="auth-description">This reset link is invalid or has expired.</p>
          <ButtonLink icon="email" variant="primary" className="auth-submit" href="/forgot-password">Request a new link</ButtonLink>
        </>
      )}
    </section>
  );
}
