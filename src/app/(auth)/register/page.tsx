import { redirect } from 'next/navigation';
import { AuthForm } from '@/features/auth/auth-form';
import { createClient } from '@/lib/supabase/server';

export default async function RegisterPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect('/');

  return (
    <section aria-labelledby="register-title" className="auth-card surface">
      <p className="eyebrow">Start tracking</p>
      <h1 id="register-title">Create your account</h1>
      <p className="auth-description">Create a private space to organize your job applications.</p>
      <AuthForm mode="register" />
      <p className="auth-footnote">A profile is created securely when your account is registered.</p>
    </section>
  );
}
