import type { ReactNode } from 'react';
import Link from 'next/link';
import { ThemeToggle } from '@/features/auth/theme-toggle';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth-page">
      <div className="auth-topbar page-wrap">
        <Link className="brand" href="/">Application Tracker</Link>
        <ThemeToggle showIcon />
      </div>
      <div className="auth-content">{children}</div>
    </main>
  );
}
