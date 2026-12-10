"use client";

import { useEffect, useRef } from "react";

/**
 * The hero render (an MEP assembly building itself on a white stage).
 *
 * 2026-12-10, client: "when the website opens, it's not starting with the
 * animation, it's a still photo of the AHU". Before this, the finished
 * assembly (a still) showed until React hydrated, and only laptops got the
 * video, which then jumped back to its empty first frame. Now:
 *
 * - The inline script below runs while the HTML is parsed, before the first
 *   paint and without waiting for React. It picks the file for the screen
 *   (phones get a 960x720 crop of about 0.85 MB; wider screens 1080p of about
 *   2.3 MB) and starts it. It also shows the video's own first frame as the
 *   poster, so the page opens on the animation's first frame, not the
 *   finished still.
 * - The finished still (next/image, rendered by CinematicHero) stays the
 *   fallback for reduced motion, Save-Data, 2G, no JavaScript, autoplay
 *   refused (e.g. iOS Low Power Mode) or a failed download. CSS in
 *   globals.css swaps the two on the box's data-video attribute.
 * - Inline scripts don't run on client-side navigations, so the effect runs
 *   the same function when the visitor comes back to the homepage via a link.
 */
const SOURCES = { phone: "/videos/hero-mep-phone.mp4", wide: "/videos/hero-mep-desktop.mp4" };
const FIRST_FRAME = "/images/hero/first-frame.webp";

// Self-contained, plain JavaScript: it is also serialised into the inline script.
function startHeroVideo(box: HTMLElement | null, sources: { phone: string; wide: string }, firstFrame: string) {
  if (!box) return;
  const video = box.querySelector("video");
  if (!video || video.getAttribute("src")) return;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || (conn && (conn.saveData || /2g$/.test(conn.effectiveType || "")))) return;
  const fallBack = () => {
    box.removeAttribute("data-video");
    video.pause();
  };
  video.muted = true;
  video.poster = firstFrame;
  video.src = window.matchMedia("(max-width: 767px)").matches ? sources.phone : sources.wide;
  box.setAttribute("data-video", "on");
  video.addEventListener("error", fallBack);
  const playing = video.play();
  if (playing && playing.catch) playing.catch(fallBack);
}

const INLINE = `(${startHeroVideo.toString()})(document.currentScript&&document.currentScript.parentNode,${JSON.stringify(SOURCES)},${JSON.stringify(FIRST_FRAME)})`;

export function HeroVideo({ label }: { label: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    startHeroVideo(ref.current?.parentElement ?? null, SOURCES, FIRST_FRAME);
  }, []);

  return (
    <>
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="none"
        className="absolute inset-0 h-full w-full object-cover"
        aria-label={label}
        suppressHydrationWarning
      />
      {/* Runs on full page loads only; see the effect for client navigations.
          type is text/plain on the client so React doesn't warn about
          rendering a script; suppressHydrationWarning covers the mismatch. */}
      <script
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: INLINE }}
      />
    </>
  );
}
