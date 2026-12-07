"use client";

import { useEffect, useRef } from "react";

const VIDEO_SRC = "/videos/hero-mep.mp4";

/**
 * The hero render, loaded conditionally. The <video> is server-rendered with
 * no src/<source> (and no poster: the still underneath it is a responsive
 * next/image, see CinematicHero), so the browser cannot start fetching the
 * 5 MB file before this effect decides. Phones (<768px), Save-Data and
 * prefers-reduced-motion keep the still; everyone else gets the src attached
 * client-side and the video plays over the still. Same box, no layout shift.
 */
export function HeroVideo({ label }: { label: string }) {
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
      className="absolute inset-0 h-full w-full object-cover"
      aria-label={label}
    />
  );
}
