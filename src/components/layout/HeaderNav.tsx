"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";
import { motion } from "framer-motion";
import Image from "@/components/ui/Image";
import { ButtonLink } from "@/components/ui/Button";
import { useReducedMotionSafe } from "@/components/motion/useReducedMotionSafe";
import { SYSTEM_COLOR, SYSTEM_SHORT, type SystemSlug } from "@/components/engineering/model";
import { footerNav, type NavGroup } from "@/lib/navigation";
import { services } from "@/content/services";
import { siteSettings } from "@/content/site-settings";
import { cn } from "@/lib/cn";

// Current section: exact match, or any page nested under the item's route.
function isActive(pathname: string, href?: string) {
  if (!href || href === "/") return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function HeaderNav({ items }: { items: NavGroup[] }) {
  const pathname = usePathname();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenGroup(null);
    }
    function onClick(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenGroup(null);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  return (
    <>
      <div ref={navRef} className="hidden lg:flex items-center gap-0 xl:gap-1">
        {items.map((item) => (
          <div key={item.label} className="relative">
            {item.children ? (
              <button
                type="button"
                aria-expanded={openGroup === item.label}
                onClick={() => setOpenGroup((cur) => (cur === item.label ? null : item.label))}
                className="flex items-center gap-1.5 px-2.5 py-2 text-sm xl:px-3.5 font-medium text-(--color-ink) hover:text-(--color-brand-blue) transition-colors"
              >
                {item.label}
                <span aria-hidden="true" className={cn("text-[10px] transition-transform", openGroup === item.label && "rotate-180")}>
                  ▾
                </span>
              </button>
            ) : (
              <Link
                href={item.href as Route}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
                className={cn(
                  "block px-2.5 py-2 text-sm font-medium xl:px-3.5 transition-colors hover:text-(--color-brand-blue)",
                  isActive(pathname, item.href) ? "text-(--color-brand-blue)" : "text-(--color-ink)"
                )}
              >
                {item.label}
              </Link>
            )}

            {item.children && openGroup === item.label && (
              <div className="absolute left-0 top-full mt-2 w-80 border border-(--color-line) bg-(--color-paper-raised) shadow-[0_12px_32px_-12px_rgba(13,21,36,0.25)] py-2">
                {item.children.map((child) => (
                  <Link
                    key={child.href}
                    href={child.href as Route}
                    onClick={() => setOpenGroup(null)}
                    className="block px-4 py-2.5 text-sm text-(--color-ink) hover:bg-(--color-paper) hover:text-(--color-brand-blue) transition-colors"
                  >
                    {child.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        aria-expanded={mobileOpen}
        aria-label="Open menu"
        onClick={() => setMobileOpen(true)}
        className="lg:hidden -mr-2.5 flex h-11 w-11 flex-col items-center justify-center gap-1.5"
      >
        <span className="block h-[1.5px] w-6 bg-(--color-ink)" />
        <span className="block h-[1.5px] w-6 bg-(--color-ink)" />
        <span className="block h-[1.5px] w-4 bg-(--color-ink) self-end mr-2.5" />
      </button>

      {mobileOpen &&
        createPortal(
          <MobileMenu items={items} onClose={() => setMobileOpen(false)} />,
          document.body
        )}
    </>
  );
}

function MobileMenu({ items, onClose }: { items: NavGroup[]; onClose: () => void }) {
  const pathname = usePathname();
  const reduce = useReducedMotionSafe();
  const phone = siteSettings.phone ?? "";
  const tel = phone.replace(/[^+\d]/g, "");
  const company = footerNav.find((g) => g.title === "Company")?.links ?? [];
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Keyboard focus (2026-12-14 audit: it stayed on the page behind the
  // menu): start on Close, and hand it back to the menu button on close.
  // Its own effect with no dependencies, so it runs once per open, not on
  // every re-render of the header.
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    return () => opener?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      // Tab and Shift+Tab cycle within the menu instead of reaching the
      // page underneath it.
      if (e.key === "Tab" && dialogRef.current) {
        const items = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        const inside = dialogRef.current.contains(document.activeElement);
        if (e.shiftKey && (!inside || document.activeElement === first)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  // Redesigned 2026-12-08 ("the phone UI ... needs to be rethought"): every
  // destination visible at once (no collapsed groups), the six disciplines
  // one tap away, and the phone number and email as real tap targets.
  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto overscroll-contain bg-(--color-paper) lg:hidden"
    >
      <div className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between border-b border-(--color-line) bg-(--color-paper) px-5 sm:h-18 sm:px-8">
        <Link href="/" onClick={onClose} className="flex items-center">
          <Image
            src="/images/brand/airtech-logo.png"
            alt={siteSettings.companyName}
            width={640}
            height={109}
            sizes="188px"
            className="h-7 w-auto sm:h-8"
          />
        </Link>
        <button
          ref={closeRef}
          type="button"
          aria-label="Close menu"
          onClick={onClose}
          className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-(--color-ink) transition-colors hover:bg-(--color-paper-raised)"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <motion.nav
        initial={reduce ? false : { y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-1 flex-col px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8"
        aria-label="Main"
      >
        <ul>
          {items.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.label} className="border-b border-(--color-line)">
                <Link
                  href={item.href as Route}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-14 items-center justify-between gap-4 py-3 font-display text-[1.5rem] font-semibold tracking-[-0.015em]",
                    active ? "text-(--color-brand-blue)" : "text-(--color-ink)"
                  )}
                >
                  {item.label}
                  <span aria-hidden="true" className="text-lg text-(--color-brand-blue)">&rarr;</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="mt-7 font-mono text-[0.75rem] font-medium uppercase tracking-[0.14em] text-(--color-steel)">Disciplines</p>
        <ul className="mt-3 grid grid-cols-2 gap-2">
          {services.map((svc) => (
            <li key={svc.slug}>
              <Link
                href={`/expertise/${svc.slug}` as Route}
                onClick={onClose}
                className="flex min-h-11 items-center gap-2 rounded-[4px] border border-(--color-line) bg-(--color-paper-raised) px-3 py-2 text-sm font-medium text-(--color-ink)"
              >
                <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: SYSTEM_COLOR[svc.slug as SystemSlug] }} />
                {SYSTEM_SHORT[svc.slug as SystemSlug] ?? svc.name}
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-7 font-mono text-[0.75rem] font-medium uppercase tracking-[0.14em] text-(--color-steel)">Company</p>
        <ul className="mt-1 flex flex-wrap gap-x-5">
          {company.map((l) => (
            <li key={l.href}>
              <Link href={l.href as Route} onClick={onClose} className="inline-flex min-h-11 items-center text-body text-(--color-ink-soft)">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-8">
          <div className="grid grid-cols-2 gap-2">
            {phone && (
              <a href={`tel:${tel}`} className="flex min-h-12 flex-col justify-center rounded-[4px] border border-(--color-line) px-3 py-2">
                <span className="font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-(--color-steel)">Call</span>
                <span className="text-sm font-medium text-(--color-ink)">{phone}</span>
              </a>
            )}
            <a
              href={`mailto:${siteSettings.primaryEmail}`}
              className="flex min-h-12 flex-col justify-center rounded-[4px] border border-(--color-line) px-3 py-2"
            >
              <span className="font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-(--color-steel)">Email</span>
              <span className="truncate text-sm font-medium text-(--color-ink)">{siteSettings.primaryEmail}</span>
            </a>
          </div>
          <ButtonLink href="/contact/project-enquiry" size="lg" className="mt-3 w-full" onClick={onClose}>
            Enquire about a project
          </ButtonLink>
        </div>
      </motion.nav>
    </motion.div>
  );
}
