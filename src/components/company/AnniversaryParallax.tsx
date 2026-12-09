"use client";

import { useRef } from "react";
import Image from "@/components/ui/Image";
import { useScrollGsap } from "@/components/motion/useScrollGsap";

// 2026-11-19: a strict 12-column grid (row 1 = 8 + 4, row 2 = 4 + 8), one
// row height, equal gutters and one radius. The parallax now drifts each
// photo inside its fixed frame instead of moving the frames out of line.
const FRAME = "relative col-span-12 aspect-[4/3] overflow-hidden rounded-[4px] sm:aspect-[16/10] lg:aspect-auto lg:h-[420px]";
const PHOTOS = [
  { src: "/images/team/anniversary-stage-original.jpg", alt: "Airtech's leadership on stage under the '25 years of legacy, built together' backdrop", cls: `${FRAME} lg:col-span-8`, pos: "object-center", speed: -5 },
  { src: "/images/team/anniversary-md-address-original.jpg", alt: "The Managing Director addressing the team at the anniversary", cls: `${FRAME} sm:col-span-6 lg:col-span-4`, pos: "object-[78%_center]", speed: 5 },
  { src: "/images/team/anniversary-cake-original.jpg", alt: "Cutting the 25th-anniversary cake", cls: `${FRAME} sm:col-span-6 lg:col-span-4`, pos: "object-center", speed: 5 },
  { src: "/images/team/anniversary-hall-original.jpg", alt: "The anniversary celebration hall", cls: `${FRAME} lg:col-span-8`, pos: "object-center", speed: -5 },
];

/**
 * The 25th anniversary (2026-10-07): a giant outlined "RELIABILITY MATTERS"
 * line runs across the section while the client's event photographs drift
 * at different speeds as the visitor scrolls. 2026-10-29: on white, not the
 * dark navy block (client: no dark blue blocks).
 */
export function AnniversaryParallax() {
  const ref = useRef<HTMLElement>(null);

  useScrollGsap(ref, (gsap) => {
    gsap.utils.toArray<HTMLElement>(ref.current!.querySelectorAll("[data-speed]")).forEach((el) => {
      const speed = Number(el.dataset.speed);
      gsap.fromTo(el, { yPercent: speed }, { yPercent: -speed, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } });
    });
    gsap.fromTo(
      ref.current!.querySelector("[data-line]"),
      { xPercent: 5 },
      { xPercent: -30, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } }
    );
  });

  return (
    <section ref={ref} id="anniversary" className="relative isolate scroll-mt-24 overflow-hidden border-t border-(--color-line) bg-white py-20 text-(--color-ink) sm:py-28">
      <p
        data-line
        aria-hidden="true"
        className="pointer-events-none whitespace-nowrap font-display text-[16vw] leading-none font-bold max-md:hidden tracking-[-0.05em] text-transparent [-webkit-text-stroke:1.5px_rgba(0,142,209,0.28)]"
      >
        Reliability Matters · Reliability Matters
      </p>

      <div className="mx-auto mt-6 w-full max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <div>
            <p className="font-mono text-[0.75rem] font-medium uppercase tracking-[0.2em] text-(--color-brand-blue)">2000 — 2025</p>
            <h2 className="mt-4 font-display text-display-l font-semibold leading-[1.04] text-balance">25 years of legacy, built together.</h2>
          </div>
          <p className="max-w-md text-body-l leading-relaxed text-(--color-steel) lg:justify-self-end">
            In 2025 the whole Airtech team came together to mark a quarter-century under the banner the
            company was built on.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-12 gap-4 sm:gap-6">
          {PHOTOS.map((p) => (
            <figure key={p.src} className={p.cls}>
              <div data-speed={p.speed} className="absolute inset-x-0 -top-[8%] -bottom-[8%] will-change-transform">
                <Image src={p.src} alt={p.alt} fill sizes="(min-width: 1024px) 66vw, 100vw" className={`object-cover ${p.pos}`} />
              </div>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
