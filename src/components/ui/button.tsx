import {
  Archive, ArrowLeft, ArrowRight, ArrowRightLeft, BriefcaseBusiness, CalendarPlus,
  ChevronLeft, ChevronRight, ClipboardPlus, Download, Eye, FilePlus2, KeyRound,
  ListFilter, LoaderCircle, LogIn, LogOut, Mail, Menu, Pencil, Plus, Repeat2, Reply,
  RotateCcw, Save, Search, Send, Trash2, Upload, UserPlus, X,
} from 'lucide-react';
import Link from 'next/link';
import type { ComponentProps } from 'react';

const icons = {
  add: Plus, edit: Pencil, delete: Trash2, save: Save, close: X, menu: Menu, preview: Eye,
  download: Download, upload: Upload, search: Search, filter: ListFilter, reset: RotateCcw,
  reapply: Repeat2, archive: Archive, activity: ClipboardPlus, interview: CalendarPlus,
  offer: FilePlus2, back: ArrowLeft, forward: ArrowRight, status: ArrowRightLeft,
  previous: ChevronLeft, next: ChevronRight, applications: BriefcaseBusiness,
  send: Send, reply: Reply, password: KeyRound, email: Mail,
  signIn: LogIn, signOut: LogOut, register: UserPlus,
};

export type ButtonIconName = keyof typeof icons;

export function ButtonIcon({ name }: { name: ButtonIconName }) {
  const Icon = icons[name];
  return <Icon aria-hidden="true" className="size-4 shrink-0" />;
}

export type ButtonVariant = 'primary' | 'secondary' | 'destructive';

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'primary-button',
  secondary: 'secondary-button',
  destructive: 'destructive-button',
};

export function buttonClassName(variant: ButtonVariant = 'secondary', className?: string) {
  return className ? `${variantClasses[variant]} gap-2 ${className}` : `${variantClasses[variant]} gap-2`;
}

type ButtonProps = ComponentProps<'button'> & {
  variant?: ButtonVariant;
  icon?: ButtonIconName;
  pending?: boolean;
  pendingLabel?: string;
};

/** Native button with variants. While pending it is disabled and announces the pending label. */
export function Button({
  variant = 'secondary',
  icon,
  pending = false,
  pendingLabel,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      aria-busy={pending || undefined}
      className={buttonClassName(variant, className)}
      disabled={disabled || pending}
      type={type}
    >
      {pending ? (
        <LoaderCircle aria-hidden="true" className="size-4 shrink-0 motion-safe:animate-spin" />
      ) : icon && <ButtonIcon name={icon} />}
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: ButtonVariant; icon?: ButtonIconName };

export function ButtonLink({ icon, children, variant = 'secondary', className, ...props }: ButtonLinkProps) {
  return (
    <Link {...props} className={buttonClassName(variant, className)}>
      {icon && <ButtonIcon name={icon} />}
      {children}
    </Link>
  );
}
