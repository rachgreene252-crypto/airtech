"use client";

import { useEffect, useRef } from "react";

const VIDEO_SRC = "/videos/hero-mep.mp4";

/**
 * The hero render, loaded conditionally. The <video> is server-rendered with
 * the poster only and no src/<source>, so the browser cannot start fetching
 * the 5 MB file before this effect decides. Phones (<768px), Save-Data and
 * prefers-reduced-motion keep the poster; everyone else gets the src
 * attached client-side. The element's box never changes, so no layout shift.
 */
export function HeroVideo({ poster, label }: { poster: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const wide = window.matchMedia("(min-width: 768px)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!wide || reduced || conn?.saveData) return;
    video.src = VIDEO_SRC;
    video.play().catch(() => {
      // Autoplay refused (e.g. low-power mode): the poster stays visible.
    });
  }, []);

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="none"
      poster={poster}
      className="absolute inset-0 h-full w-full object-cover"
      aria-label={label}
    />
  );
}
