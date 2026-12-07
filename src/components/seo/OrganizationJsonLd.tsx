import { siteSettings } from "@/content/site-settings";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.airtech.com.np";

/**
 * Only verified/client-confirmed fields are encoded — no employee counts,
 * project counts or ratings. The head-office phone was confirmed by
 * management 2026-12-07; the India office's number was supplied by the
 * client. Publishing unverified figures as structured data would index
 * misinformation just as surely as printing it on the page.
 *
 * The India LLP is a separate legal entity, so it is described as a
 * subOrganization with its own address rather than a second address of
 * the Nepal company. Mirrors src/content/offices.ts.
 */
export function OrganizationJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: siteSettings.companyName,
    alternateName: siteSettings.brandName,
    url: siteUrl,
    logo: `${siteUrl}/images/brand/airtech-logo.png`,
    email: siteSettings.primaryEmail,
    ...(siteSettings.phone && { telephone: siteSettings.phone }),
    foundingDate: siteSettings.establishedYear,
    slogan: siteSettings.tagline,
    address: {
      "@type": "PostalAddress",
      streetAddress: "1st Floor, Sharada Complex, Panchyan Marg, Thapathali",
      addressLocality: "Kathmandu",
      addressCountry: "NP",
    },
    areaServed: ["NP", "IN"],
    subOrganization: {
      "@type": "Organization",
      name: "Airtech M&E India LLP",
      email: "info@airtech.com.in",
      telephone: "+91 33 4641 0853",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Unit No. 306, Merlin Matrix, DN-10, Salt Lake City, Sector V",
        addressLocality: "Kolkata",
        addressRegion: "West Bengal",
        postalCode: "700091",
        addressCountry: "IN",
      },
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
