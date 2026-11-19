import { ButtonLink } from "@/components/ui/Button";

/**
 * Fixed mobile CTA bar. Rendered per-page (Projects, Industries, Service &
 * Support only — AIRTECH_FINAL_EXPERIENCE_SPEC.md §3), never globally: a
 * persistent bar on every page, including e.g. /company/careers, would be
 * noise rather than conversion support.
 *
 * Because the bar is fixed, it used to sit over the footer's last line at
 * the bottom of the page. The <style> below is only in the document while
 * the bar is mounted, and pads the site footer (the sibling of <main>) by
 * exactly the bar's height below lg: 1px border + 0.75rem top padding +
 * the 52px lg button (3.25rem) + max(0.75rem, safe-area) bottom padding.
 */
const FOOTER_SPACER_CSS = `@media (max-width: 63.99rem) {
  #main-content ~ footer {
    padding-bottom: calc(1px + 4rem + max(0.75rem, env(safe-area-inset-bottom)));
  }
}`;

export function StickyEnquiryBar() {
  return (
    <>
      <style>{FOOTER_SPACER_CSS}</style>
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-(--color-line) bg-(--color-paper-raised)/95 backdrop-blur supports-backdrop-blur:bg-(--color-paper-raised)/85 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <ButtonLink href="/contact/project-enquiry" size="lg" className="w-full">
          Enquire
        </ButtonLink>
      </div>
    </>
  );
}
