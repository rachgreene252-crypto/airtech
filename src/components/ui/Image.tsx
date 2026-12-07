import NextImage, { type ImageProps } from "next/image";

/**
 * Every photograph on the site goes through here (2026-10-08, "I want the
 * best quality of all images"): next/image at quality 90 instead of the
 * default 75. 90 is allow-listed in next.config.ts `images.qualities`.
 *
 * `priority` is deprecated in Next.js 16. For a hero image its docs
 * recommend an eager, high-priority fetch over a <link rel="preload">, so
 * call sites keep writing `priority` and get that here.
 */
export default function Image({ quality = 90, alt, priority, ...props }: ImageProps) {
  const hero = priority ? { loading: "eager" as const, fetchPriority: "high" as const } : {};
  return <NextImage quality={quality} alt={alt} {...hero} {...props} />;
}
