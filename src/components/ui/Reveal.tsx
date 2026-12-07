"use client";

import { useRef, type ReactNode } from "react";
import { motion } from "framer-motion";
import { useRevealPhase } from "@/components/motion/useRevealPhase";

/**
 * A single fade-up, once, when the content scrolls into view (client
 * request 2026-09-10: more animation, more life). Content already on screen
 * when the page loads is left exactly as the server painted it, so the
 * first screen never waits for JavaScript to become visible; see
 * useRevealPhase. Respects prefers-reduced-motion.
 */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { phase } = useRevealPhase(ref);
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={false}
      animate={phase === "armed" ? { opacity: 0, y: 18 } : { opacity: 1, y: 0 }}
      transition={phase === "shown" ? { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] } : { duration: 0 }}
    >
      {children}
    </motion.div>
  );
}
