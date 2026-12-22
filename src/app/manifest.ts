import type { MetadataRoute } from 'next';
import { APP_ICON_BACKGROUND } from '@/lib/pwa/app-icon';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Job Application Tracker',
    short_name: 'Job Tracker',
    description: 'Manage and track your job applications.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    // The light theme's background and primary colors; the installed app follows the theme once loaded.
    background_color: '#f8fafc',
    theme_color: APP_ICON_BACKGROUND,
    categories: ['productivity', 'business'],
    icons: [
      { src: '/app-icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/app-icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/app-icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Add application', url: '/applications/new' },
      { name: 'Follow-ups', url: '/follow-ups' },
    ],
  };
}
