'use client';

import { useEffect } from 'react';

/**
 * Registers /sw.js so the app can be installed and shows an offline page instead of the browser's
 * error. Production builds only: in development, unhashed build files would be served stale.
 * Renders nothing.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .catch(() => {
        // The app works the same without it; installing and the offline page are just unavailable.
      });
  }, []);
  return null;
}
