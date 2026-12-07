"use client";

import { useRef, type ReactNode } from "react";
import { motion } from "framer-motion";
import { useRevealPhase } from "@/components/motion/useRevealPhase";

/**
 * Image-frame entrance: the frame wipes open from the bottom edge as it
 * scrolls into view, once. Used for large photographs only (text keeps the
 * plainer Reveal fade). Photos already on screen at load are left as the
 * server painted them (see useRevealPhase). clip-path + transform only, no
 * layout work; reduced motion leaves everything visible.
 */
export function ClipReveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { phase } = useRevealPhase(ref, "0px 0px -8% 0px");
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={false}
      animate={
        phase === "armed"
          ? { clipPath: "inset(18% 0% 0% 0%)", opacity: 0.001, y: 24 }
          : { clipPath: "inset(0% 0% 0% 0%)", opacity: 1, y: 0 }
      }
      transition={phase === "shown" ? { duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] } : { duration: 0 }}
    >
      {children}
    </motion.div>
  );
}
