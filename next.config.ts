import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    // Resume uploads go through a Server Action: a 5 MB file plus multipart overhead.
    // The Proxy buffers up to 10 MB by default, so it needs no change.
    serverActions: { bodySizeLimit: '6mb' },
  },
  async headers() {
    return [
      {
        // Browsers must always fetch the latest service worker, and it may only load same-origin scripts.
        source: '/sw.js',
        headers: [
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
