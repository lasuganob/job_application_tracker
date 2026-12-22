/*
 * Service worker for the installable app.
 *
 * Privacy rule: pages, Server Action and API responses, and Supabase data are private to the
 * signed-in user, so they are NEVER cached here. Only two things are stored:
 *   1. The static /offline page, shown when a page can't load without a connection.
 *   2. Hashed build assets under /_next/static/ (scripts, styles), which are identical for every
 *      user and never change once built.
 * Everything else goes straight to the network as if there were no service worker.
 */

const CACHE = 'jat-static-v1';
const OFFLINE_URL = '/offline';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const response = await fetch(OFFLINE_URL, { cache: 'reload' });
      if (!response.ok) throw new Error('Offline page could not be cached');
      // Also store the scripts and styles the offline page needs, so it renders styled.
      const html = await response.clone().text();
      const assets = [...new Set(html.match(/\/_next\/static\/[^"'\s)?#]+/g) ?? [])];
      await cache.put(OFFLINE_URL, response);
      await cache.addAll(assets);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Page loads: always the network; the offline page only when the network fails.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(OFFLINE_URL)) ?? Response.error()),
    );
    return;
  }

  // Hashed build assets: safe to serve from the cache, and they never change.
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      })(),
    );
  }
  // Anything else is not intercepted.
});
