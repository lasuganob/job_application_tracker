'use client';

import { Button } from '@/components/ui/button';

/** Reloads the page the user was trying to open; the service worker shows it if the network is back. */
export function RetryButton() {
  return <Button icon="reset" onClick={() => window.location.reload()} variant="primary">Try again</Button>;
}
