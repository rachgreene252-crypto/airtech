import type { NextConfig } from "next";

/**
 * Old airtech.com.np (PHP site) URLs → their new pages. Permanent, so
 * search engines move the old pages' ranking across when the domain is
 * pointed at this site.
 */
const LEGACY_REDIRECTS: Array<[string, string]> = [
  ["/index.php", "/"],
  ["/index.html", "/"],
  ["/index-2.html", "/"],
  ["/about.php", "/company"],
  ["/careers.php", "/company/careers"],
  ["/contact_us.php", "/contact"],
  ["/projects.php", "/projects"],
  ["/services.php", "/expertise"],
  ["/services/hvac.php", "/expertise/hvac"],
  ["/services/electrical-services.php", "/expertise/electrical"],
  ["/services/plumbing-services.php", "/expertise/plumbing-public-health"],
  ["/services/firefighting-systems.php", "/expertise/fire-protection"],
  ["/services/service-support.php", "/service-support"],
  ["/projects/hotels-and-resorts.php", "/projects?industry=hospitality"],
  ["/projects/hospitals.php", "/projects?industry=healthcare"],
  ["/projects/pharmaceuticals-and-laboratories.php", "/projects?industry=pharmaceuticals"],
  ["/projects/industries.php", "/projects?industry=industrial"],
  ["/projects/banks-and-corporate-institutions.php", "/projects?industry=banking-financial"],
  ["/projects/telecom.php", "/projects?industry=telecom-data-centres"],
  ["/projects/embassies-ingo.php", "/projects?industry=embassies-ingos"],
  ["/projects/auditorium-halls-theaters-studios.php", "/projects?industry=auditoriums-studios"],
];

const SECURITY_HEADERS = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Next 16.4 asks for an explicit choice. false keeps the full-page
  // prefetching the site was built and tested with on 16.3.
  partialPrefetching: false,
  poweredByHeader: false,
  experimental: {
    // Default 1MB is too small for the project-enquiry form's document
    // upload. Vercel Functions reject request bodies over 4.5MB, so the
    // form caps attachments at 4MB (src/lib/enquiry.ts) and this limit
    // only needs to sit just above that.
    serverActions: {
      bodySizeLimit: "4.5mb",
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // 90 is the site default (src/components/ui/Image.tsx); 75 stays allowed
    // for anything still calling next/image directly.
    qualities: [75, 90],
    // Photographs are cached for a year once optimised.
    minimumCacheTTL: 31536000,
  },
  typedRoutes: true,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  async redirects() {
    return [
      ...LEGACY_REDIRECTS.map(([source, destination]) => ({ source, destination, permanent: true })),
      // Sanity Studio removed 2026-11-26 (never connected; content lives in src/content).
      { source: "/studio/:path*", destination: "/", permanent: true },
      // Engineering Library removed 2026-10-29 (client: "we will cut off").
      { source: "/resources/:slug*", destination: "/expertise", permanent: false },
      { source: "/engineering-library/:slug*", destination: "/expertise", permanent: false },
      // Merged 2026-09-28: same resort was listed twice (client filename
      // "The Terraces Resort & Spa, Lalitpur").
      { source: "/projects/the-terraces-resort-spa", destination: "/projects/the-terrace-resort-lalitpur", permanent: true },
      // 2026-10-29 client brief: Hyatt Place → Hyatt Centric; Aloft and
      // Marwadi Parishad withdrawn from the portfolio.
      { source: "/projects/hyatt-place-kathmandu", destination: "/projects/hyatt-centric-kathmandu", permanent: true },
      { source: "/projects/aloft-kathmandu-thamel", destination: "/projects?industry=hospitality", permanent: false },
      { source: "/projects/marwadi-parishad", destination: "/projects", permanent: false },
    ];
  },
};

export default nextConfig;
