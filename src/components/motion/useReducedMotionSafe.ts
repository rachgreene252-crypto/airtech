"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

const getSnapshot = () => window.matchMedia(QUERY).matches;
const getServerSnapshot = () => false;

/**
 * Hydration-safe `prefers-reduced-motion`.
 *
 * framer-motion's `useReducedMotion` reads the media query on the very first
 * client render, so for a visitor with Reduce Motion switched on, any markup
 * that branches on it differs from the server HTML and React throws a
 * hydration error (#418) and re-renders the whole tree. This returns false on
 * the server and during hydration, then the visitor's real setting
 * immediately after.
 */
export function useReducedMotionSafe(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
