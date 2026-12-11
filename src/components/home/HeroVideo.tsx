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
 *   refused (e.g. iOS Low Power Mode), a failed download, or a connection
 *   too slow for it (not started within 4 s, or stalled for 2.5 s). CSS in
 *   globals.css swaps the two on the box's data-video attribute.
 * - Inline scripts don't run on client-side navigations, so the effect runs
 *   the same function when the visitor comes back to the homepage via a link.
 */
const SOURCES = { phone: "/videos/hero-mep-phone.mp4", wide: "/videos/hero-mep-desktop.mp4" };
const FIRST_FRAME = "/images/hero/first-frame.webp";

// Self-contained, plain JavaScript: it is also serialised into the inline script.
function startHeroVideo(box: HTMLElement | null, sources: { phone: string; wide: string }, firstFrame: string) {
  // Decide once per rendered hero. The inline script decides on a full page
  // load; the effect must not then restart a video it chose not to play or
  // gave up on. A hero React renders on a client navigation has no marker.
  if (!box || box.hasAttribute("data-hero-init")) return;
  box.setAttribute("data-hero-init", "");
  const video = box.querySelector("video");
  if (!video) return;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || (conn && (conn.saveData || /2g$/.test(conn.effectiveType || "")))) return;
  let timer = 0;
  let started = false;
  // Back to the finished still, and stop downloading.
  const fallBack = () => {
    window.clearTimeout(timer);
    if (box.getAttribute("data-video") !== "on") return;
    box.removeAttribute("data-video");
    video.pause();
    video.removeAttribute("poster");
    video.removeAttribute("src");
    video.load();
  };
  // A slow connection would leave the empty first frame up, or freeze the
  // assembly half-built: give it 4 s to start and 2.5 s per stall, then show
  // the finished still instead. A background tab waits until it is shown.
  const deadline = (ms: number) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(function check() {
      if (document.hidden) timer = window.setTimeout(check, 1000);
      else fallBack();
    }, ms);
  };
  video.muted = true;
  video.poster = firstFrame;
  video.src = window.matchMedia("(max-width: 767px)").matches ? sources.phone : sources.wide;
  box.setAttribute("data-video", "on");
  video.addEventListener("error", fallBack);
  video.addEventListener("playing", () => {
    started = true;
    window.clearTimeout(timer);
  });
  video.addEventListener("waiting", () => {
    if (started) deadline(2500);
  });
  deadline(4000);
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
