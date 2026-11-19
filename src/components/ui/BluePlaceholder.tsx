import { cn } from "@/lib/cn";

/**
 * Replaces TechnicalPlaceholder everywhere a photograph is missing. Never
 * renders a fake photo. 2026-11-19: was a graded dark-blue field, which
 * read as a broken image beside real photography and broke the "no dark
 * blocks" rule; now the light brand tint with faint drawing-sheet grid
 * lines and a thin line-drawn building in text blue, plus an honest,
 * sentence-case caption in dark ink. The name is kept for its callers.
 *
 * Parents that overlay their own text (ProjectTile) can push the icon up
 * with padding through `className`; the icon scales down for thumbnails.
 */
export function BluePlaceholder({
  label,
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "absolute inset-0 flex items-center justify-center overflow-hidden bg-(--color-brand-blue-tint)",
        className
      )}
    >
      <svg
        className="absolute inset-0 h-full w-full text-(--color-brand-blue) opacity-[0.12]"
        viewBox="0 0 300 200"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 150 H300 M50 0 V200 M150 0 V200 M250 0 V200 M0 55 H300 M0 105 H300"
          stroke="currentColor"
          strokeWidth={0.75}
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <svg
        className="relative h-auto w-[34%] max-w-[4.5rem] min-w-6 text-(--color-brand-blue)"
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.25}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {/* Tower + low wing, windows, ground line. */}
        <path d="M6 42h36M12 42V10l14-4v36M26 16h10v26M17 14h4M17 20h4M17 26h4M17 32h4M30 22h2M30 28h2M30 34h2M17 42v-5h4v5" />
      </svg>
      {label && (
        <p className="absolute inset-x-0 bottom-0 p-5 font-sans text-label font-medium text-(--color-ink-soft)">
          {label}
        </p>
      )}
    </div>
  );
}
