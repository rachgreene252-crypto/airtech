"use client";

import { useRef } from "react";
import Image from "@/components/ui/Image";
import Link from "next/link";
import type { Route } from "next";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { useScrollGsap } from "@/components/motion/useScrollGsap";

export type HeroStat = { value: string; label: string };

/**
 * /company opening (2026-10-07, "still very boring and simple").
 *
 * On desktop the page opens on a giant "25" knocked out of a paper-white
 * sheet: the 25th-anniversary team photo shows through the numerals. As the
 * visitor scrolls, a window opens from between the digits until the whole
 * team fills the screen, then the headline and the company's numbers land
 * on top. The paper sheet uses `mix-blend-mode: screen`, so anything drawn
 * in black on it becomes a window onto the photo.
 *
 * 2026-10-29 refinement (concept kept, per brief): shorter runway (250vh),
 * eased window/content phases under a softer scrub, correct <dl> order.
 *
 * Phones and reduced-motion visitors get the finished state directly (the
 * motion-safe / md variants below), with no pinned scroll.
 *
 * 2026-12-08 phone redesign: on phones the photo is a band at the top and the
 * headline, buttons and numbers sit below it on paper, in ink. Laid over a
 * crowd of blue shirts, the white/blue headline was hard to read.
 */
export function CompanyHero({ stats, careersHref }: { stats: HeroStat[]; careersHref: Route }) {
  const ref = useRef<HTMLElement>(null);

  useScrollGsap(ref, (gsap) => {
    const q = gsap.utils.selector(ref);
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: ref.current, start: "top top", end: "bottom bottom", scrub: 0.8 },
    });
    tl.fromTo(q("[data-photo]"), { scale: 1.22 }, { scale: 1, duration: 1 }, 0)
      .to(q("[data-intro]"), { opacity: 0, y: -40, duration: 0.18 }, 0)
      .fromTo(q("[data-digits]"), { scale: 1 }, { scale: 1.9, duration: 0.5 }, 0)
      .fromTo(q("[data-window]"), { scaleX: 0, scaleY: 0.06 }, { scaleX: 1, scaleY: 0.06, duration: 0.22, ease: "power2.inOut" }, 0.06)
      .to(q("[data-window]"), { scaleY: 1, duration: 0.26, ease: "power2.inOut" }, 0.28)
      .to(q("[data-mask]"), { opacity: 0, duration: 0.08 }, 0.52)
      .fromTo(q("[data-shade]"), { opacity: 0 }, { opacity: 1, duration: 0.18 }, 0.5)
      .fromTo(q("[data-content]"), { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.22, ease: "power3.out" }, 0.62)
      .fromTo(q("[data-stat]"), { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: 0.04, duration: 0.14, ease: "power3.out" }, 0.74)
      .to({}, { duration: 0.12 });
  });

  return (
    <section ref={ref} className="relative bg-(--color-paper) md:motion-safe:h-[250vh]">
      <div className="relative flex flex-col overflow-hidden md:h-[calc(100svh-4.5rem)] md:min-h-[600px] md:motion-safe:sticky md:motion-safe:top-18">
        <div data-photo className="relative aspect-[4/3] will-change-transform md:absolute md:inset-0 md:aspect-auto">
          <Image
            src="/images/team/anniversary-team-original.jpg"
            alt="The Airtech team gathered for the company's 25th anniversary"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[center_60%]"
          />
        </div>
        <div
          data-shade
          aria-hidden="true"
          className="absolute inset-0 max-md:hidden md:bg-[linear-gradient(180deg,rgba(12,16,20,0)_35%,rgba(12,16,20,0.4)_100%),linear-gradient(90deg,rgba(12,16,20,0.55)_0%,rgba(12,16,20,0.25)_45%,rgba(12,16,20,0)_72%)] md:motion-safe:opacity-0"
        />

        {/* The paper sheet with the "25" window (desktop, motion only). */}
        <div
          data-mask
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden items-center justify-center overflow-hidden bg-(--color-paper) mix-blend-screen md:motion-safe:flex"
        >
          <span
            data-digits
            className="select-none font-display text-[min(62vh,44vw)] leading-[0.8] font-bold tracking-[-0.07em] text-black will-change-transform"
          >
            25
          </span>
          <span data-window className="absolute inset-0 origin-center bg-black will-change-transform" style={{ transform: "scale(0, 0.06)" }} />
        </div>

        <div data-intro aria-hidden="true" className="pointer-events-none absolute inset-0 hidden flex-col items-center justify-between py-10 md:motion-safe:flex">
          <p className="font-mono text-[0.75rem] font-medium uppercase tracking-[0.3em] text-(--color-brand-blue)">
            Airtech Industries · 25th anniversary, 2025
          </p>
          <div className="flex flex-col items-center gap-3">
            <p className="font-display text-[1.75rem] font-semibold tracking-[-0.015em] text-(--color-ink)">
              years of <span className="text-(--color-brand-blue)">reliability</span>.
            </p>
            <span className="flex flex-col items-center gap-2 font-mono text-[0.6875rem] uppercase tracking-[0.3em] text-(--color-steel)">
              Scroll
              <span className="block h-10 w-px animate-pulse bg-(--color-brand-blue)" />
            </span>
          </div>
        </div>

        <div data-content className="relative flex flex-1 flex-col md:motion-safe:opacity-0">
        <Container className="flex flex-1 flex-col justify-end pt-7 pb-10 sm:pb-14 md:pt-0">
          <p className="flex items-center gap-3 font-mono text-[0.75rem] font-medium uppercase tracking-[0.22em] text-(--color-brand-blue) md:text-white/85">
            <span aria-hidden="true" className="h-px w-8 bg-(--color-brand-blue-vivid) md:bg-(--color-brand-blue-soft)" />
            About Airtech · Est. 2000
          </p>
          <h1 className="mt-4 max-w-[18ch] font-display text-[2.25rem] leading-[1.04] font-semibold tracking-[-0.03em] text-balance text-(--color-ink) sm:text-[3.5rem] md:mt-5 md:text-white md:[text-shadow:0_2px_28px_rgba(0,0,0,0.3)] lg:text-[4.5rem]">
            Built around one idea: <span className="text-(--color-brand-blue) md:text-(--color-brand-blue-soft)">reliability matters.</span>
          </h1>
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-7 sm:flex sm:flex-wrap sm:items-center sm:gap-4">
            <ButtonLink href={"#story" as Route} size="lg" className="max-sm:px-4">
              Our story
            </ButtonLink>
            <Link
              href={careersHref}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-(--color-line-strong) px-4 py-3.5 text-base font-medium text-(--color-ink) transition-all duration-200 hover:-translate-y-0.5 sm:px-7 md:border-white/45 md:text-white md:hover:border-white md:hover:bg-white md:hover:text-(--color-ink)"
            >
              <span className="sm:hidden">Careers</span>
              <span className="max-sm:hidden">Careers at Airtech</span> <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
          {/* 2026-11-19: the numbers sit on a light paper band, not navy (client: no dark blue blocks). */}
          <dl className="mt-8 grid grid-cols-2 gap-x-5 gap-y-6 rounded-[4px] border border-(--color-line) bg-(--color-paper)/95 px-5 py-6 sm:grid-cols-4 sm:px-8 md:mt-10 md:border-white/60 md:shadow-[0_18px_40px_-24px_rgba(12,16,20,0.45)] md:backdrop-blur-sm">
            {stats.map((s) => (
              <div key={s.label} data-stat className="flex flex-col-reverse justify-end border-l-2 border-(--color-brand-blue-vivid) pl-4">
                <dt className="mt-2 font-mono text-[0.75rem] uppercase tracking-[0.16em] text-(--color-brand-blue)">{s.label}</dt>
                <dd className="font-display text-[1.75rem] leading-none font-semibold tracking-[-0.03em] text-(--color-ink) tabular-nums sm:text-[2.25rem] lg:text-[2.75rem]">
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
        </Container>
        </div>
      </div>
    </section>
  );
}
