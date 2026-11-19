import type { Metadata } from "next";
import { Section } from "@/components/ui/Section";
import { Suspense } from "react";
import { EnquiryForm, EnquiryFormFromUrl } from "@/components/forms/EnquiryForm";
import { EnquiryHero, EnquiryHeroFromUrl } from "@/components/forms/EnquiryHero";
import { industries } from "@/content/industries";

export const metadata: Metadata = {
  title: "Inquire for Services",
  description:
    "Tell Airtech about your HVAC, electrical, PHE, fire-protection, ELV or integrated MEP project. Our engineering team responds within one business day.",
};

export default function ProjectEnquiryPage() {
  return (
    <>
      {/* The header and form both adapt to `?need=` (e.g. amc-service from
          Service & Support); the static fallbacks are the default project
          versions, so the page stays prerendered. */}
      <Suspense fallback={<EnquiryHero />}>
        <EnquiryHeroFromUrl />
      </Suspense>
      <Section>
        <div className="mx-auto max-w-2xl">
          <Suspense fallback={<EnquiryForm industries={industries} />}>
            <EnquiryFormFromUrl industries={industries} />
          </Suspense>
        </div>
      </Section>
    </>
  );
}
