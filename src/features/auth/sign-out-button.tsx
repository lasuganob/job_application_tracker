'use client';

import { useFormStatus } from 'react-dom';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button className="secondary-button sign-out-button" disabled={pending} type="submit">
      {pending ? 'Signing out…' : 'Sign out'}
    </button>
  );
}

export function SignOutButton({ action }: { action: () => Promise<void> }) {
  return <form action={action}><SubmitButton /></form>;
}
