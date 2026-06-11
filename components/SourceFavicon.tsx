"use client";

import { useState } from "react";

// Deterministic fallback colours for the monogram avatar.
const COLORS = [
  "bg-emerald-500",
  "bg-teal-500",
  "bg-sky-500",
  "bg-indigo-500",
  "bg-rose-500",
  "bg-amber-500",
  "bg-fuchsia-500",
];

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function faviconUrl(url: string): string {
  const h = hostname(url);
  return h ? `https://www.google.com/s/favicons?sz=64&domain=${h}` : "";
}

function monogram(name: string): string {
  const m = name.match(/[A-Za-z0-9]/);
  return m ? m[0].toUpperCase() : "?";
}

function pickColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}

type Props = {
  /** Any URL on the source's domain (article URL or homepage). */
  url: string;
  /** Source name — used for the alt text and the fallback monogram. */
  name: string;
  /** Pixel size of the square icon. */
  size?: number;
  className?: string;
};

/**
 * Shows a website's favicon, falling back to a coloured monogram if the
 * favicon fails to load (handled in JS via the <img> onError event).
 */
export function SourceFavicon({ url, name, size = 16, className = "" }: Props) {
  const [failed, setFailed] = useState(false);
  const fav = faviconUrl(url);
  const px = `${size}px`;

  if (!fav || failed) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center rounded font-bold leading-none text-white ${pickColor(name)} ${className}`}
        style={{ width: px, height: px, fontSize: size * 0.58 }}
      >
        {monogram(name)}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={fav}
      alt={name}
      width={size}
      height={size}
      onError={() => setFailed(true)}
      className={`shrink-0 rounded bg-white object-contain ${className}`}
      style={{ width: px, height: px }}
    />
  );
}
