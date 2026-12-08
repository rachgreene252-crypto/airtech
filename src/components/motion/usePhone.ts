"use client";

import { useSyncExternalStore } from "react";

/** Below Tailwind's `md` breakpoint (768px). */
const QUERY = "(max-width: 767.98px)";

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

/**
 * True on phone-width screens. The server (and the first client render)
 * assume "not a phone", like useReducedMotionSafe, so hydration matches;
 * phones switch right after.
 */
export function usePhone(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
}
