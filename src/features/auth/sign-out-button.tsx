'use client';

import { SubmitButton } from '@/components/ui/submit-button';

export function SignOutButton({ action }: { action: () => Promise<void> }) {
  return (
    <form action={action}>
      <SubmitButton icon="signOut" className="sign-out-button w-full text-sm" pendingLabel="Signing out…" variant="secondary">
        Sign out
      </SubmitButton>
    </form>
  );
}
