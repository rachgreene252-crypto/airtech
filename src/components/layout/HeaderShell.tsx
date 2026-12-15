import Image from "@/components/ui/Image";
import Link from "next/link";
import { primaryNav } from "@/lib/navigation";
import { siteSettings } from "@/content/site-settings";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/cn";
import { HeaderNav } from "./HeaderNav";

/** Presentational header chrome, shared by the solid default and the
 * homepage's transparent-over-hero state (see HeaderClient). Kept separate
 * so it can also serve as the Suspense fallback for `usePathname` (Cache
 * Components requires a Suspense boundary around it — the fallback state
 * is simply "solid", which is also the correct permanent state for every
 * non-home route).
 *
 * Inline nav from lg (1024px), not xl: between lg and xl the tagline is
 * hidden and the nav/link gaps tighten so logo + five links + Careers +
 * Enquire fit a 1024px viewport with ~30px to spare (measured). */
export function HeaderShell({ transparent }: { transparent: boolean }) {
  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-colors duration-300",
        transparent
          ? "border-transparent bg-gradient-to-b from-white/85 via-white/45 to-transparent"
          : // Phones: solid, no backdrop blur (costly to repaint on every scroll frame there).
            "border-(--color-line) bg-(--color-paper) md:bg-(--color-paper)/90 md:backdrop-blur md:supports-backdrop-blur:bg-(--color-paper)/75"
      )}
    >
      {/* Below 360px (iPhone SE 1st gen, small Androids) the logo, Enquire and
          the menu button only fit with a smaller logo and gaps: at 320px the
          menu button was squeezed to 26px and pushed the page 5px sideways
          (2026-12-14 audit). 360px and up are unchanged. */}
      <Container className="flex h-16 items-center justify-between gap-4 py-3 max-[359px]:gap-3 sm:h-18 xl:gap-6">
        <Link href="/" className="flex items-center gap-3 shrink-0">
          <Image
            src="/images/brand/airtech-logo.png"
            alt={siteSettings.companyName}
            width={640}
            height={109}
            // Shown 28-32px tall (165-188px wide): fetch that, not 1920px.
            // Eager, but normal priority, so the hero photo gets the bandwidth first.
            sizes="188px"
            loading="eager"
            className="h-7 w-auto max-[359px]:h-6 sm:h-8"
          />
          <span className="hidden sm:inline lg:hidden xl:inline font-mono text-[0.75rem] uppercase tracking-[0.14em] text-(--color-steel)">
            {siteSettings.tagline}
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-1 lg:hidden">
          {/* Phones and tablets: the one action, always one tap away (replaces
              the fixed bottom bar some pages had, which covered content). */}
          <ButtonLink href="/contact/project-enquiry" size="md" className="px-4 py-2 max-[359px]:px-3">
            Enquire
          </ButtonLink>
        </div>
        <HeaderNav items={primaryNav} />

        <div className="hidden lg:flex shrink-0 items-center gap-2.5">
          <ButtonLink href="/company/careers" variant="secondary" size="md">
            Careers
          </ButtonLink>
          <ButtonLink href="/contact/project-enquiry" size="md">
            Enquire
          </ButtonLink>
        </div>
      </Container>
    </header>
  );
}
