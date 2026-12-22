/**
 * The app icon: the sidebar's ClipboardList mark (lucide) in white on the primary blue, drawn for
 * next/og ImageResponse. Colors are the light theme's --primary / --primary-foreground: icons are
 * images and cannot read CSS variables.
 */
export const APP_ICON_BACKGROUND = '#1d4ed8';
const APP_ICON_FOREGROUND = '#ffffff';

/**
 * `markScale` is the share of the image the mark fills. Maskable icons keep it inside the central
 * safe zone (a circle of 80% of the width), because launchers crop them to their own shape.
 */
export function AppIconImage({ size, markScale }: { size: number; markScale: number }) {
  const mark = Math.round(size * markScale);
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: APP_ICON_BACKGROUND,
      }}
    >
      <svg
        fill="none"
        height={mark}
        stroke={APP_ICON_FOREGROUND}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        viewBox="0 0 24 24"
        width={mark}
      >
        <rect height="4" rx="1" ry="1" width="8" x="8" y="2" />
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <path d="M12 11h4" />
        <path d="M12 16h4" />
        <path d="M8 11h.01" />
        <path d="M8 16h.01" />
      </svg>
    </div>
  );
}
