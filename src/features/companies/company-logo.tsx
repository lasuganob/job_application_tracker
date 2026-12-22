import Image from 'next/image';

const sizes = { sm: 32, md: 40, lg: 64 } as const;

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? `${words[0][0]}${words[1][0]}` : name.trim().slice(0, 2)).toUpperCase() || '?';
}

/**
 * A company's logo at a fixed size, or its initials when there is no logo. Logos are signed Storage
 * links that change hourly, so they are not run through image optimization.
 * Pass `decorative` when the company name is already shown next to it.
 */
export function CompanyLogo({
  name,
  url,
  size = 'md',
  decorative = false,
}: {
  name: string;
  url: string | null;
  size?: keyof typeof sizes;
  decorative?: boolean;
}) {
  const pixels = sizes[size];
  if (url) {
    return (
      <Image
        alt={decorative ? '' : name}
        className="shrink-0 border border-border bg-surface object-contain"
        height={pixels}
        src={url}
        style={{ width: pixels, height: pixels }}
        unoptimized
        width={pixels}
      />
    );
  }
  return (
    <span
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : name}
      className="grid shrink-0 place-items-center bg-secondary font-semibold text-secondary-foreground"
      role={decorative ? undefined : 'img'}
      style={{ width: pixels, height: pixels, fontSize: pixels / 2.75 }}
    >
      {initials(name)}
    </span>
  );
}
