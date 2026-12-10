import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { WorkspaceSidebar } from '@/components/layout/workspace-sidebar';
import { signOutAction } from '@/features/auth/actions';
import { createClient } from '@/lib/supabase/server';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/sign-in');

  return (
    <div className="min-h-dvh md:flex">
      <WorkspaceSidebar signOutAction={signOutAction} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
