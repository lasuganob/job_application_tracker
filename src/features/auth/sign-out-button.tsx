'use client';

import { useFormStatus } from 'react-dom';
import { LogOut } from 'lucide-react';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button className="secondary-button sign-out-button w-full gap-2 text-sm" disabled={pending} type="submit">
      <LogOut aria-hidden="true" className="size-4 shrink-0" />
      {pending ? 'Signing out…' : 'Sign out'}
    </button>
  );
}

export function SignOutButton({ action }: { action: () => Promise<void> }) {
  return <form action={action}><SubmitButton /></form>;
}
