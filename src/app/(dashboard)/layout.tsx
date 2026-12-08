import type { ReactNode } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ThemeToggle } from '@/features/auth/theme-toggle';
import { SignOutButton } from '@/features/auth/sign-out-button';
import { signOutAction } from '@/features/auth/actions';
import { createClient } from '@/lib/supabase/server';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/sign-in');

  return (
    <div className="dashboard-frame">
      <header className="dashboard-header">
        <div className="page-wrap header-inner">
          <Link className="brand" href="/">Application Tracker</Link>
          <nav aria-label="Main navigation" className="header-actions">
            <Link aria-current="page" className="nav-link" href="/">Overview</Link>
            <ThemeToggle />
            <span className="account-email">{user.email ?? 'Signed in'}</span>
            <SignOutButton action={signOutAction} />
          </nav>
        </div>
      </header>
      {children}
    </div>
  );
}
