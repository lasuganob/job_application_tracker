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
  PanelLeftClose,
  PanelLeftOpen,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { SignOutButton } from '@/features/auth/sign-out-button';
import { ThemeToggle } from '@/features/auth/theme-toggle';
import { ProfileAvatar } from '@/features/profile/profile-avatar';

const collapsedLinkClass = 'nav-link size-11 justify-center hover:bg-muted aria-[current=page]:hover:bg-accent';

const links = [
  { label: 'Dashboard', segment: null, href: '/', icon: LayoutDashboard },
  { label: 'Applications', segment: 'applications', href: '/applications', icon: BriefcaseBusiness },
  { label: 'Resumes', segment: 'resumes', href: '/resumes', icon: FileText },
  { label: 'Follow-ups', segment: 'follow-ups', href: '/follow-ups', icon: Bell },
  { label: 'Companies', segment: 'companies', href: '/companies', icon: Building2 },
  { label: 'Reports', segment: 'reports', href: '/reports', icon: ChartColumn },
] as const;

export type SidebarAccount = { name: string; initials: string; photoUrl: string | null };

const desktopQuery = '(min-width: 48rem)';

function subscribeToViewport(update: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener('change', update);
  return () => media.removeEventListener('change', update);
}

export function WorkspaceSidebar({
  account,
  signOutAction,
}: {
  account: SidebarAccount;
  signOutAction: () => Promise<void>;
}) {
  const segment = useSelectedLayoutSegment();
  const desktop = useSyncExternalStore(
    subscribeToViewport,
    () => window.matchMedia(desktopQuery).matches,
    () => false,
  );
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [desktopExpanded, setDesktopExpanded] = useState(true);
  const expanded = desktop ? desktopExpanded : mobileExpanded;
  const setExpanded = desktop ? setDesktopExpanded : setMobileExpanded;
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const ToggleIcon = expanded ? PanelLeftClose : PanelLeftOpen;
  const toggleLabel = expanded ? 'Hide menu' : 'Show menu';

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
    <div className="flex gap-1 pr-1 md:sticky md:top-0 md:z-10 md:h-dvh md:shrink-0 md:gap-2 md:pr-0">
      <button
        aria-controls="workspace-sidebar"
        aria-expanded={expanded}
        aria-label={toggleLabel}
        className="secondary-button order-last mt-1 size-11 shrink-0 self-start md:mt-3"
        onClick={() => {
          setExpanded(!expanded);
          setAccountOpen(false);
        }}
        title={toggleLabel}
        type="button"
      >
        <ToggleIcon aria-hidden="true" className="size-4 shrink-0" />
      </button>
      <aside
        id="workspace-sidebar"
        className={expanded
          ? 'flex min-w-0 flex-1 flex-col gap-3 border-b border-border bg-surface p-3 text-surface-foreground md:w-64 md:flex-none md:border-r md:border-b-0'
          : 'relative flex min-w-0 flex-1 flex-wrap items-center border-b border-border bg-surface p-1 text-surface-foreground md:w-16 md:flex-none md:flex-col md:flex-nowrap md:gap-1 md:border-r md:border-b-0 md:p-2'}
      >
        <div className={expanded ? 'flex items-center justify-between gap-1' : 'flex md:flex-col md:gap-1'}>
          <Link
            aria-label={expanded ? undefined : 'Application Tracker'}
            className={expanded ? 'brand flex min-h-11 items-center gap-2 wrap-anywhere' : collapsedLinkClass}
            href="/"
            title={expanded ? undefined : 'Application Tracker'}
          >
            <ClipboardList aria-hidden="true" className={expanded ? 'size-5 shrink-0' : 'size-4 shrink-0'} />
            {expanded && 'Application Tracker'}
          </Link>
        </div>
        <nav aria-label="Main navigation" className="md:min-h-0 md:overflow-y-auto md:p-1 md:-m-1">
          <ul className={expanded ? 'grid grid-cols-2 gap-1 sm:grid-cols-3 md:grid-cols-1' : 'flex flex-wrap md:flex-col md:gap-1'}>
            {links.map(({ label, segment: target, href, icon: Icon }) => (
              <li key={href}>
                <Link
                  aria-current={segment === target ? 'page' : undefined}
                  aria-label={expanded ? undefined : label}
                  className={expanded ? 'nav-link w-full gap-2 wrap-anywhere hover:underline' : collapsedLinkClass}
                  href={href}
                  title={expanded ? undefined : label}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  {expanded && <span>{label}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className={expanded ? 'mt-auto grid shrink-0 gap-2 border-t border-border pt-3' : 'ml-auto flex shrink-0 gap-1 md:mt-auto md:ml-0 md:flex-col'}>
          <div
            className={expanded ? 'relative' : 'md:relative'}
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
              aria-controls="workspace-account-menu"
              aria-expanded={accountOpen}
              aria-label={`${account.name} account options`}
              className={expanded ? 'flex min-h-11 w-full items-center gap-2 px-2 text-left hover:bg-muted' : 'grid size-11 place-items-center hover:bg-muted'}
              onClick={() => setAccountOpen(!accountOpen)}
              ref={accountButtonRef}
              title={expanded ? undefined : 'Account options'}
              type="button"
            >
              <ProfileAvatar initials={account.initials} size="sm" url={account.photoUrl} />
              {expanded && (
                <>
                  <span className="flex-1 wrap-anywhere text-sm font-semibold">{account.name}</span>
                  <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
                </>
              )}
            </button>
            <div
              id="workspace-account-menu"
              hidden={!accountOpen}
              className={expanded
                ? 'surface absolute inset-x-0 top-full z-10 mt-1 p-1 md:top-auto md:bottom-full md:mt-0 md:mb-1'
                : 'surface absolute top-full right-2 z-10 mt-1 w-40 p-1 md:top-auto md:right-auto md:bottom-0 md:left-full md:mt-0 md:ml-1'}
            >
              <Link
                aria-current={segment === 'profile' ? 'page' : undefined}
                className="nav-link w-full gap-2 hover:underline"
                href="/profile"
                onClick={() => setAccountOpen(false)}
              >
                <UserRound aria-hidden="true" className="size-4 shrink-0" />
                Profile
              </Link>
              <SignOutButton action={signOutAction} />
            </div>
          </div>
          <ThemeToggle showIcon iconOnly={!expanded} />
        </div>
      </aside>
    </div>
  );
}
