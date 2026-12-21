import Link from 'next/link';
import type { ComponentProps } from 'react';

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
  pending?: boolean;
  pendingLabel?: string;
};

/** Native button with variants. While pending it is disabled and announces the pending label. */
export function Button({
  variant = 'secondary',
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
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: ButtonVariant };

export function ButtonLink({ variant = 'secondary', className, ...props }: ButtonLinkProps) {
  return <Link {...props} className={buttonClassName(variant, className)} />;
}
