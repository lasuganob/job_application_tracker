import type { ReactNode } from 'react';
import { WorkspaceSidebar } from '@/components/layout/workspace-sidebar';
import { signOutAction } from '@/features/auth/actions';
import { getViewerProfile, initialsFor, requireViewer } from '@/services/current-user';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const viewer = await requireViewer();
  const profile = await getViewerProfile();
  const displayName = profile.fullName ?? viewer.email;

  return (
    <div className="min-h-dvh md:flex">
      <WorkspaceSidebar
        account={{ name: displayName, initials: initialsFor(profile.fullName, viewer.email) }}
        signOutAction={signOutAction}
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
