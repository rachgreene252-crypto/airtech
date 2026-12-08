"use client";

import { useRef, type ReactNode } from "react";
import { useScrollGsap } from "@/components/motion/useScrollGsap";
import { cn } from "@/lib/cn";

type Part = string | { text: string; className?: string };

/**
 * A statement that lights up word by word as it scrolls through the
 * viewport. Words start dim and brighten in reading order, scrubbed to
 * scroll. Without motion they are simply at full strength.
 *
 * The dimming is only set up once the visitor starts scrolling, and only
 * while the statement is still below the fold, so the dim state is never
 * seen appearing. A visitor who doesn't scroll (or a screen reader, or an
 * automated contrast check) gets the text at full strength.
 */
export function ScrollWords({
  parts,
  className,
  dimOpacity = 0.16,
  as: Tag = "p",
  after,
}: {
  parts: Part[];
  className?: string;
  dimOpacity?: number;
  as?: "p" | "h2" | "blockquote";
  after?: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useScrollGsap(ref, (gsap) => {
    const el = ref.current!;
    const words = gsap.utils.toArray<HTMLElement>(el.querySelectorAll("[data-w]"));
    let tween: ReturnType<typeof gsap.fromTo> | undefined;
    const arm = () => {
      window.removeEventListener("scroll", arm);
      // Already in view when scrolling starts: leave it lit.
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      tween = gsap.fromTo(
        words,
        { opacity: dimOpacity },
        {
          opacity: 1,
          ease: "none",
          stagger: 0.08,
          scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 42%", scrub: 0.4 },
        }
      );
    };
    window.addEventListener("scroll", arm, { passive: true });
    return () => {
      window.removeEventListener("scroll", arm);
      // Created outside the matchMedia context, so undone here.
      tween?.scrollTrigger?.kill();
      tween?.kill();
      gsap.set(words, { clearProps: "opacity" });
    };
  }, 768); // phones: always full strength (faded words read as "hidden")

  let i = 0;
  const words = parts.flatMap((p, pi) => {
    const text = typeof p === "string" ? p : p.text;
    const cls = typeof p === "string" ? undefined : p.className;
    return (pi > 0 ? " " + text : text)
      .split(/(\s+)/)
      .filter(Boolean)
      .map((w) =>
        /^\s+$/.test(w) ? (
          " "
        ) : (
          <span key={i++} data-w className={cn("inline-block", cls)}>
            {w}
          </span>
        )
      );
  });

  return (
    <Tag ref={ref as never} className={className}>
      {words}
      {after}
    </Tag>
  );
}
