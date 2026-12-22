'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

export default function WorkspaceError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Server errors arrive with only a digest; this never exposes server details to the page.
    console.error(error);
  }, [error]);

  return (
    <main className="page-wrap dashboard-main">
      <div className="state-card surface" role="alert">
        <h1 className="text-2xl">Something went wrong</h1>
        <p>This page could not be displayed. Your saved data has not been changed.</p>
        <Button icon="reset" onClick={() => retry()} variant="primary">Try again</Button>
      </div>
    </main>
  );
}
