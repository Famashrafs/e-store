/**
 * The customer's picture, or their initials when they have not added one.
 * Both shapes are the same circle, so the header does not jump on upload.
 */
export interface AvatarProps {
  name: string;
  avatarUrl?: string | null;
  /** Pixel size of the circle. */
  size?: number;
  className?: string;
}

export function initialsFrom(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

  if (parts.length === 0) {
    return "?";
  }

  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";

  return `${first}${last}`.toUpperCase();
}

export default function Avatar({
  name,
  avatarUrl,
  size = 32,
  className = "",
}: AvatarProps) {
  const style = { width: size, height: size };

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt=""
        width={size}
        height={size}
        style={style}
        className={`shrink-0 rounded-full object-cover ring-1 ring-line ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{ ...style, fontSize: Math.max(10, Math.round(size * 0.38)) }}
      className={`flex shrink-0 items-center justify-center rounded-full bg-ink font-bold uppercase tracking-[0.02em] text-cream ${className}`}
    >
      {initialsFrom(name)}
    </span>
  );
}
