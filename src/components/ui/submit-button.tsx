'use client';

import { useFormStatus } from 'react-dom';
import { Button, type ButtonIconName, type ButtonVariant } from './button';

/** Submit button that reflects its parent form's pending state and blocks duplicate submissions. */
export function SubmitButton({
  children,
  icon,
  pendingLabel,
  variant = 'primary',
  className,
  name,
  value,
}: {
  icon: ButtonIconName;
  children: React.ReactNode;
  pendingLabel: string;
  variant?: ButtonVariant;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      className={className}
      icon={icon}
      name={name}
      pending={pending}
      pendingLabel={pendingLabel}
      type="submit"
      value={value}
      variant={variant}
    >
      {children}
    </Button>
  );
}
