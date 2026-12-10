import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import type { Route } from "next";
import { Reveal } from "@/components/ui/Reveal";
import { SYSTEM_COLOR } from "@/components/engineering/model";
import Image from "@/components/ui/Image";
import { HeroVideo } from "./HeroVideo";

// 2026-10-07 client: the first thing after the video should say what
// Airtech does. The service line is now the headline; "Keeping Nepal
// moving" drops to the meta line, and the six disciplines sit right under it.
const DISCIPLINES = [
  { label: "HVAC", href: "/expertise/hvac", color: SYSTEM_COLOR.hvac },
  { label: "Electrical", href: "/expertise/electrical", color: SYSTEM_COLOR.electrical },
  { label: "PHE", href: "/expertise/plumbing-public-health", color: SYSTEM_COLOR["plumbing-public-health"] },
  { label: "Fire protection", href: "/expertise/fire-protection", color: SYSTEM_COLOR["fire-protection"] },
  { label: "ELV", href: "/expertise/elv-security", color: SYSTEM_COLOR["elv-security"] },
  { label: "BMS", href: "/expertise/bms-systems-integration", color: SYSTEM_COLOR["bms-systems-integration"] },
];

/**
 * Section 01, Hero.
 *
 * Rebuilt 2026-09-15, replacing the scroll-scrubbed logo-reveal canvas
 * entirely, per direct feedback ("remove the frame animation/scroll
 * thing"). The client supplied a real 3D engineering-visualisation video
 * (an exploded MEP assembly: AHU, ductwork, fire-protection and domestic
 * water pipework, cable tray, a pump skid, on a clean white stage), a
 * genuinely premium, on-brand asset that needs no interaction gimmick to
 * land. It just autoplays, muted and looped, the moment the page opens.
 *
 * 2026-09-16, fixed the video panel reading as "pasted on" rather than
 * part of the page: it used a flat white backing and cut off sharply where
 * the text panel began. The bottom edge now fades into the exact same
 * background colour the text panel sits on, so the video dissolves into
 * the page instead of ending at a hard rectangle.
 *
 * 2026-11-19: that fade went to flat --color-paper, but the page behind the
 * text panel is the sitewide artwork (body::before), so a hard line was
 * still visible. The block is now masked to transparent over its last
 * 120px, so the render (on its --color-paper stage) feathers into whatever
 * the page canvas shows. On desktop the block's height is tied to the
 * viewport (100svh - 540px, 320px min) so eyebrow, headline and Enquire
 * sit inside the first screen at 1440x900.
 *
 * 2026-12-10: every screen, phones included, now opens on the video's first
 * frame and plays it straight away; the finished still is only the fallback
 * (reduced motion, Save-Data, autoplay refused). See HeroVideo.
 */
const POSTER = "/images/hero/poster.webp";

export function CinematicHero() {
  return (
    <div className="relative w-full">
      <div
        data-hero-media
        suppressHydrationWarning
        className="relative h-[36svh] min-h-[260px] w-full overflow-hidden bg-(--color-paper) sm:h-[56svh] lg:h-[clamp(320px,calc(100svh-540px),62svh)] lg:min-h-0"
        style={{
          maskImage: "linear-gradient(to bottom, #000 calc(100% - 120px), transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, #000 calc(100% - 120px), transparent)",
        }}
      >
        {/* The finished assembly, as a responsive image: shown when the
            video can't or shouldn't play (HeroVideo decides before first
            paint; globals.css hides this while the video is on). */}
        <Image
          src={POSTER}
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
        />
        <HeroVideo
          label="A 3D visualisation of a coordinated MEP installation: ductwork, fire-protection and domestic water pipework, cable tray and a pump skid"
        />
      </div>
      <HeroTextPanel />
    </div>
  );
}

// Every line arrives on its own beat instead of the whole panel fading up
// as one flat block, per "add animation to this as well" — eyebrow,
// headline, subcopy, buttons, then the meta line, each a touch later than
// the last. Reveal already handles prefers-reduced-motion and fires
// on-mount for above-the-fold content like this since it's in view
// immediately.
function HeroTextPanel() {
  return (
    <section
      // Phones: left-aligned and tighter, so the buttons are in the first screen.
      className="relative bg-site-texture px-5 pt-4 pb-12 text-left sm:px-10 sm:py-20 sm:text-center lg:pt-10"
      aria-label="Airtech Industries: integrated MEP and HVAC engineering"
    >
      <div className="mx-auto flex max-w-3xl flex-col items-start sm:items-center lg:max-w-[58rem]">
        <Reveal delay={0}>
          <p className="font-mono text-label uppercase tracking-[0.14em] text-(--color-brand-blue)">
            Integrated MEP &amp; HVAC engineering · Nepal · Since 2000
          </p>
        </Reveal>
        <Reveal delay={0.12}>
          <h1 className="mt-4 max-w-[22ch] font-display sm:mt-7 text-display-xl font-semibold leading-[1.05] tracking-[-0.025em] text-balance text-(--color-ink) lg:mt-5 lg:max-w-[24ch] lg:text-[3.75rem]">
            Integrated MEP and HVAC, from first drawing to{" "}
            <span className="text-(--color-brand-blue)">commissioning</span>.
          </h1>
        </Reveal>
        <Reveal delay={0.24}>
          <p className="mt-4 max-w-xl text-body leading-relaxed text-(--color-steel) sm:mt-7 sm:text-body-l lg:mt-5">
            And the years of support that follow. Six building systems designed, installed and
            maintained by one accountable engineering team.
          </p>
        </Reveal>
        <Reveal delay={0.3} className="max-sm:order-1">
          <ul className="mt-8 flex max-w-2xl flex-wrap justify-start gap-2 sm:justify-center lg:mt-6" aria-label="Engineering disciplines">
            {DISCIPLINES.map((d) => (
              <li key={d.href}>
                <Link
                  href={d.href as Route}
                  className="inline-flex items-center gap-2 rounded-full border border-(--color-line-strong) bg-(--color-paper)/80 px-3.5 py-1.5 text-sm font-medium text-(--color-ink) transition-colors hover:border-(--color-brand-blue-vivid) hover:text-(--color-brand-blue)"
                >
                  <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: d.color }} />
                  {d.label}
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={0.36} className="max-sm:w-full">
          <div className="mt-6 grid w-full grid-cols-2 gap-3 sm:mt-11 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-center sm:gap-7 lg:mt-8">
            <ButtonLink href="/contact/project-enquiry" size="lg">
              Enquire
            </ButtonLink>
            <Link
              href="/projects"
              className="inline-flex min-h-[52px] items-center justify-center rounded-full border border-(--color-line-strong) px-5 text-base font-medium text-(--color-ink) transition-colors hover:text-(--color-brand-blue) sm:min-h-11 sm:justify-start sm:rounded-none sm:border-0 sm:px-0 sm:text-sm sm:text-(--color-ink-soft) sm:underline-offset-4 sm:hover:underline"
            >
              <span className="sm:hidden">Our work</span>
              <span className="max-sm:hidden">Explore our work →</span>
            </Link>
          </div>
        </Reveal>

        <Reveal delay={0.48} className="max-sm:hidden">
          <div className="mt-14 flex items-center gap-3 text-(--color-steel-soft)">
            <span aria-hidden="true" className="hidden h-1.5 w-1.5 shrink-0 rounded-full bg-(--color-brand-blue) animate-energy-pulse sm:block" />
            <span className="font-mono text-[0.75rem] uppercase tracking-[0.22em] text-balance">
              Keeping Nepal moving · Reliability Matters
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
