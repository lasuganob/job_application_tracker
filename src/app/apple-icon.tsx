import { ImageResponse } from 'next/og';
import { AppIconImage } from '@/lib/pwa/app-icon';

// Home screen icon on iPhone and iPad. iOS rounds the corners itself.
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(<AppIconImage markScale={0.6} size={size.width} />, size);
}
