import Image from "@/components/ui/Image";
import Link from "next/link";
import type { Route } from "next";
import { cacheLife } from "next/cache";
import { Container } from "@/components/ui/Container";
import { footerNav } from "@/lib/navigation";
import { siteSettings } from "@/content/site-settings";
import { getCertifications } from "@/content/certifications";
import { getPublishedOffices } from "@/content/offices";

async function getCurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

/**
 * Rebuilt 2026-09-27 in the Air Experts / Midea footer idiom ("too big of a
 * footer still ... make it more concise and formal"): one row — brand,
 * office and email on the left, three short link columns on the right —
 * in 14px type, then a single legal line. Replaces the three-row layout
 * with 16px+ links that ran the footer past 500px tall.
 */
export async function Footer() {
  const year = await getCurrentYear();
  // Only actually-confirmed certifications (a real signed letter supplied)
  // show here — getCertifications() gates on status.
  const standards = getCertifications();
  // Regional offices (head office is already shown via siteSettings).
  const regional = getPublishedOffices().filter((o) => o.id !== "kathmandu");
  return (
    <footer className="relative mt-auto border-t border-(--color-line) bg-(--color-paper) text-(--color-ink)">
      <Container className="py-12 lg:py-14">
        <h2 className="sr-only">Site footer</h2>

        <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-5">
          <div className="col-span-2">
            <Image
              src="/images/brand/airtech-logo.png"
              alt={siteSettings.companyName}
              width={640}
              height={109}
              sizes="165px"
              className="h-7 w-auto"
            />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-(--color-steel)">
              Integrated MEP and HVAC engineering in Nepal since {siteSettings.establishedYear}.
            </p>
            <address className="mt-5 max-w-xs text-sm not-italic leading-relaxed text-(--color-steel)">
              {siteSettings.headOffice}
              <br />
              <a
                href={`mailto:${siteSettings.primaryEmail}`}
                className="mt-1 inline-flex min-h-11 items-center text-(--color-ink) transition-colors hover:text-(--color-brand-blue) lg:min-h-8"
              >
                {siteSettings.primaryEmail}
              </a>
              {siteSettings.phone && (
                <>
                  <br />
                  <a
                    href={`tel:${siteSettings.phone.replace(/[^+\d]/g, "")}`}
                    className="inline-flex min-h-11 items-center text-(--color-ink) transition-colors hover:text-(--color-brand-blue) lg:min-h-8"
                  >
                    {siteSettings.phone}
                  </a>
                </>
              )}
              <br />
              <span>Careers: </span>
              <a
                href={`mailto:${siteSettings.careersEmail}`}
                className="inline-flex min-h-11 items-center text-(--color-ink) transition-colors hover:text-(--color-brand-blue) lg:min-h-8"
              >
                {siteSettings.careersEmail}
              </a>
            </address>
            {regional.map((o) => (
              <address
                key={o.id}
                className="mt-4 max-w-xs text-sm not-italic leading-relaxed text-(--color-steel)"
              >
                <span className="font-medium text-(--color-ink)">{o.label}</span>
                <br />
                {o.address}
                {o.email && (
                  <>
                    <br />
                    <a
                      href={`mailto:${o.email}`}
                      className="mt-1 inline-flex min-h-11 items-center text-(--color-ink) transition-colors hover:text-(--color-brand-blue) lg:min-h-8"
                    >
                      {o.email}
                    </a>
                  </>
                )}
                {o.phone && (
                  <>
                    <br />
                    <a
                      href={`tel:${o.phone.replace(/[^+\d]/g, "")}`}
                      className="inline-flex min-h-11 items-center text-(--color-ink) transition-colors hover:text-(--color-brand-blue) lg:min-h-8"
                    >
                      {o.phone}
                    </a>
                  </>
                )}
              </address>
            ))}
          </div>

          {footerNav.map((group) => (
            <div key={group.title}>
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-(--color-ink)">
                {group.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href as Route}
                      className="text-sm text-(--color-steel) transition-colors hover:text-(--color-brand-blue)"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-(--color-line) pt-6 text-xs text-(--color-steel-soft) sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {siteSettings.companyName} All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {standards.length > 0 && (
              <Link href="/company/quality-certifications" className="transition-colors hover:text-(--color-ink)">
                {standards.map((c) => c.name).join(" · ")}
              </Link>
            )}
            <span>Kathmandu, Nepal · Kolkata, India</span>
          </div>
        </div>
      </Container>
    </footer>
  );
}
