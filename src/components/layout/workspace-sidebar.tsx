'use client';

import {
  Bell,
  BriefcaseBusiness,
  Building2,
  ChartColumn,
  ChevronDown,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Settings,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { Dialog, DialogCloseButton } from '@/components/ui/dialog';
import { SignOutButton } from '@/features/auth/sign-out-button';
import { ThemeToggle } from '@/features/auth/theme-toggle';
import { ProfileAvatar } from '@/features/profile/profile-avatar';


const links = [
  { label: 'Dashboard', segment: null, href: '/', icon: LayoutDashboard },
  { label: 'Applications', segment: 'applications', href: '/applications', icon: BriefcaseBusiness },
  { label: 'Resumes', segment: 'resumes', href: '/resumes', icon: FileText },
  { label: 'Follow-ups', segment: 'follow-ups', href: '/follow-ups', icon: Bell },
  { label: 'Companies', segment: 'companies', href: '/companies', icon: Building2 },
  { label: 'Reports', segment: 'reports', href: '/reports', icon: ChartColumn },
] as const;

export type SidebarAccount = { name: string; initials: string; photoUrl: string | null };

type SidebarProps = {
  account: SidebarAccount;
  signOutAction: () => Promise<void>;
};

export function WorkspaceSidebar(props: SidebarProps) {
  const menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia('(min-width: 48rem)');
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function closeOnDesktop() {
      if (desktop.matches) menu.current?.close();
    }

    closeOnDesktop();
    desktop.addEventListener('change', closeOnDesktop);
    return () => {
      desktop.removeEventListener('change', closeOnDesktop);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const brand = (
    <Link className="brand flex min-h-11 items-center gap-2 wrap-anywhere" href="/">
      <ClipboardList aria-hidden="true" className="size-5 shrink-0" />
      Application Tracker
    </Link>
  );

  return (
    <>
      <header className="flex items-center justify-between gap-2 border-b border-border bg-surface p-3 md:hidden">
        {brand}
        <Dialog
          icon="menu"
          triggerLabel=""
          triggerAccessibleLabel="Open navigation menu"
          title="Menu"
          large
          dialogRef={menu}
          onOpenChange={setOpen}
          headerActions={<DialogCloseButton>Close</DialogCloseButton>}
        >
          {open && <Navigation {...props} onNavigate={() => menu.current?.close()} />}
        </Dialog>
      </header>
      <aside className="sticky top-0 z-10 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface text-surface-foreground md:flex">
        <div className="px-3 pt-3">{brand}</div>
        <Navigation {...props} />
      </aside>
    </>
  );
}

function Navigation({ account, signOutAction, onNavigate }: SidebarProps & { onNavigate?: () => void }) {
  const segment = useSelectedLayoutSegment();
  const accountMenuId = useId();
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!accountOpen) return;

    function dismissOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !accountRef.current?.contains(event.target)) {
        setAccountOpen(false);
      }
    }

    document.addEventListener('pointerdown', dismissOnOutsideClick);
    return () => document.removeEventListener('pointerdown', dismissOnOutsideClick);
  }, [accountOpen]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
      <nav aria-label="Main navigation" className="-m-1 min-h-0 overflow-y-auto overscroll-contain p-1">
        <ul className="grid gap-1">
          {links.map(({ label, segment: target, href, icon: Icon }) => (
            <li key={href}>
              <Link
                aria-current={segment === target ? 'page' : undefined}
                className="nav-link w-full gap-2 wrap-anywhere hover:underline"
                href={href}
                onNavigate={onNavigate}
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                <span>{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-auto grid shrink-0 gap-2 border-t border-border pt-3">
        <div className="flex items-center gap-1">
          <div
            className="relative min-w-0 flex-1"
            ref={accountRef}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setAccountOpen(false);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && accountOpen) {
                event.preventDefault();
                setAccountOpen(false);
                accountButtonRef.current?.focus();
              }
            }}
          >
            <button
              aria-controls={accountMenuId}
              aria-expanded={accountOpen}
              aria-label={`${account.name} account options`}
              className="flex min-h-11 w-full items-center gap-2 px-2 text-left hover:bg-muted"
              onClick={() => setAccountOpen(!accountOpen)}
              ref={accountButtonRef}
              type="button"
            >
              <ProfileAvatar initials={account.initials} size="sm" url={account.photoUrl} />
              <span className="flex-1 wrap-anywhere text-sm font-semibold">{account.name}</span>
              <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
            </button>
            <div
              id={accountMenuId}
              hidden={!accountOpen}
              className="surface absolute inset-x-0 bottom-full z-10 mb-1 p-1"
            >
              <Link
                aria-current={segment === 'profile' ? 'page' : undefined}
                className="nav-link w-full gap-2 hover:underline"
                href="/profile"
                onNavigate={onNavigate}
                onClick={() => setAccountOpen(false)}
              >
                <UserRound aria-hidden="true" className="size-4 shrink-0" />
                Profile
              </Link>
              <SignOutButton action={signOutAction} />
            </div>
          </div>
          <Link aria-label="Settings" title="Settings" href="/settings" onNavigate={onNavigate}
            aria-current={segment === 'settings' ? 'page' : undefined}
            className="nav-link size-11 shrink-0 justify-center hover:bg-muted">
            <Settings className="size-5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
        <ThemeToggle showIcon />
      </div>
    </div>
  );
}
