import { ForgotPasswordForm } from '@/features/auth/password-reset-forms';

export default function ForgotPasswordPage() {
  return (
    <section aria-labelledby="forgot-title" className="auth-card surface">
      <p className="eyebrow">Account help</p>
      <h1 id="forgot-title">Reset your password</h1>
      <p className="auth-description">Enter your account email and we’ll send you a link to choose a new password.</p>
      <ForgotPasswordForm />
    </section>
  );
}
