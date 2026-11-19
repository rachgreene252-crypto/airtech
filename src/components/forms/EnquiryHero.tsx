"use client";

import { useSearchParams } from "next/navigation";
import { PageHero } from "@/components/ui/PageHero";
import type { Crumb } from "@/components/ui/Breadcrumbs";

const BREADCRUMBS: Crumb[] = [
  { label: "Home", href: "/" },
  { label: "Contact", href: "/contact" },
  { label: "Inquire for Services" },
];

/** Default (project) header — also the page's static Suspense fallback. */
export function EnquiryHero() {
  return (
    <PageHero
      breadcrumbs={BREADCRUMBS}
      eyebrow="Project enquiry"
      heading="Inquire for services."
      description="Tell us what you're building. A member of Airtech's engineering team will respond within one business day."
    />
  );
}

/**
 * `?need=amc-service` (the Service & Support page's CTA) is a request about
 * an existing building, not a new project, so the header says so. Same
 * response promise as the default copy; nothing new is claimed.
 */
export function EnquiryHeroFromUrl() {
  const isService = useSearchParams().getAll("need").includes("amc-service");
  if (!isService) return <EnquiryHero />;
  return (
    <PageHero
      breadcrumbs={BREADCRUMBS}
      eyebrow="Service & support"
      heading="Request service or maintenance."
      description="Tell us about the building and the systems that need attention. A member of Airtech's engineering team will respond within one business day."
    />
  );
}
