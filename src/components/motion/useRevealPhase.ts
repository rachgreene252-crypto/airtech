"use client";

import { useEffect, useState, type RefObject } from "react";
import { useReducedMotionSafe } from "./useReducedMotionSafe";

/**
 * "static": as the server rendered it, fully visible. Content that is on
 *           screen when the page loads stays here, so it paints with the
 *           HTML instead of waiting for JavaScript (this was costing phones
 *           several seconds of LCP: text and photos were sent at opacity 0).
 * "armed":  off screen when the page loaded, so hidden until it scrolls
 *           into view (it is off screen, so hiding it is never seen).
 * "shown":  scrolled into view: animate in, once.
 *
 * Without JavaScript, with reduced motion, or on a phone, everything simply
 * stays visible. Phones (2026-12-08, "a lot of things are hidden and it is
 * not smooth"): a quick flick scrolls content in faster than it can fade
 * up, so it read as blank space, then a late pop-in. There, content is
 * simply there.
 */
export type RevealPhase = "static" | "armed" | "shown";

/** Below Tailwind's `md` breakpoint. */
const PHONE = "(max-width: 767.98px)";

export function useRevealPhase(ref: RefObject<HTMLElement | null>, rootMargin = "0px 0px -80px 0px") {
  const reduce = useReducedMotionSafe();
  const [phase, setPhase] = useState<RevealPhase>("static");

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia(PHONE).matches) return;
    let classified = false;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!classified) {
            // First report: is any part of it on screen right now?
            classified = true;
            const r = entry.boundingClientRect;
            if (r.top < window.innerHeight && r.bottom > 0) {
              io.disconnect(); // on screen at load: leave it as painted
              return;
            }
            setPhase("armed");
          } else if (entry.isIntersecting) {
            setPhase("shown");
            io.disconnect();
          }
        }
      },
      { rootMargin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, reduce]);

  // Reduce Motion switched on: always visible, whatever happened before.
  return { phase: reduce ? ("static" as const) : phase, reduce };
}
