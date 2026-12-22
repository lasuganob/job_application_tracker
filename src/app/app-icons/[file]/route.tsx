import { ImageResponse } from 'next/og';
import { AppIconImage } from '@/lib/pwa/app-icon';

/**
 * Install icons referenced by the web app manifest, rendered at build time. Fixed file names (not
 * the hashed metadata icon URLs) so the manifest can list them.
 */
const icons = {
  'icon-192.png': { size: 192, markScale: 0.6 },
  'icon-512.png': { size: 512, markScale: 0.6 },
  // Maskable: the mark stays inside the 80% safe zone when launchers crop the icon.
  'maskable-512.png': { size: 512, markScale: 0.45 },
} as const;

type IconFile = keyof typeof icons;

function isIconFile(value: string): value is IconFile {
  return Object.hasOwn(icons, value);
}

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(icons).map((file) => ({ file }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!isIconFile(file)) return new Response('Not found', { status: 404 });
  const { size, markScale } = icons[file];
  return new ImageResponse(<AppIconImage markScale={markScale} size={size} />, { width: size, height: size });
}
