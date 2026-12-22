import type { Metadata } from 'next';
import { RetryButton } from './retry-button';

export const metadata: Metadata = { title: 'Offline · Job Application Tracker' };

/**
 * Shown by the service worker when a page can't be loaded because there is no connection. It is
 * static and contains no account data, so it is safe to keep in the browser cache.
 */
export default function OfflinePage() {
  return (
    <main className="page-wrap grid min-h-dvh place-items-center py-8">
      <div className="state-card surface">
        <h1 className="text-2xl">You’re offline</h1>
        <p>
          This page couldn’t be loaded because there’s no internet connection. Your applications are stored online, so
          they’ll be here when you reconnect. Nothing you saved earlier has been lost.
        </p>
        {/* The service worker shows this page at the address that failed, so retrying reloads that address. */}
        <RetryButton />
      </div>
    </main>
  );
}
