"use client";

import Image from "@/components/ui/Image";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { motion } from "framer-motion";
import { useReducedMotionSafe } from "@/components/motion/useReducedMotionSafe";
import { clientGroups, type Client } from "@/content/clients";
import { projects } from "@/content/projects";
import { cn } from "@/lib/cn";

/*
 * Register rows that have a published case study link to it. A row matches
 * a project when its normalised name equals the project's name, its slug, or
 * its approved client name, and only when exactly one project matches (a
 * group name shared by several projects stays plain text).
 */
const norm = (v: string) =>
  v.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
const CASE_STUDY = new Map<string, string>();
{
  const hits = new Map<string, Set<string>>();
  for (const p of projects) {
    const keys = [p.name, p.slug, p.clientDisplayApproved ? p.client : undefined];
    for (const k of keys) {
      if (!k) continue;
      const n = norm(k);
      if (!hits.has(n)) hits.set(n, new Set());
      hits.get(n)!.add(p.slug);
    }
  }
  for (const [n, slugs] of hits) if (slugs.size === 1) CASE_STUDY.set(n, [...slugs][0]);
}

/**
 * The client register (2026-10-01): every organisation in the client's own
 * sector lists (src/content/clients.ts), browsable by sector and
 * searchable across all of them. It sits under the project portfolio so a
 * sector with few or no published case studies (pharma, banks) still shows
 * its real depth of work.
 *
 * 2026-10-29 (client brief): the "212 organisations we've engineered for"
 * headline and the per-sector counts are gone; the register is a
 * structured directory, not a number. It follows the page's `?industry=`
 * when the industry explorer's "full client register" link is used.
 */
export function ClientRegister({ initialSector = "" }: { initialSector?: string }) {
  const reduceMotion = useReducedMotionSafe();
  const seed = clientGroups.some((g) => g.industrySlug === initialSector)
    ? initialSector
    : clientGroups[0].industrySlug;
  const [sector, setSector] = useState<string>(seed);
  const [query, setQuery] = useState("");

  useEffect(() => {
    function sync() {
      if (window.location.hash !== "#client-register") return;
      const param = new URLSearchParams(window.location.search).get("industry");
      if (param && clientGroups.some((g) => g.industrySlug === param)) {
        setSector(param);
        setQuery("");
      }
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const q = query.trim().toLowerCase();
  const group = clientGroups.find((g) => g.industrySlug === sector) ?? clientGroups[0];

  // A search runs across every sector, so a visitor looking for one name
  // doesn't have to guess which tab it lives under.
  const results = useMemo(() => {
    if (!q) return null;
    return clientGroups.flatMap((g) =>
      g.clients
        .filter((c) => `${c.name} ${c.city ?? ""}`.toLowerCase().includes(q))
        .map((c) => ({ ...c, sectorLabel: g.label }))
    );
  }, [q]);

  const list: (Client & { sectorLabel?: string })[] = results ?? group.clients;
  // When every row carries the same scope, it is stated once above the list
  // instead of as a column of identical tags.
  const scopes = new Set(list.map((c) => c.scope));
  const sharedScope = scopes.size === 1 ? [...scopes][0] : undefined;
  const statedScope = sharedScope ?? (results ? undefined : group.scope);
  const logos = results ? [] : group.clients.filter((c) => c.logo);

  return (
    <section id="client-register" aria-labelledby="client-register-heading" className="scroll-mt-20 border-t border-(--color-line) py-16 sm:py-20 lg:py-24">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-end lg:gap-16">
        <div>
          <p className="font-mono text-[0.75rem] font-medium uppercase tracking-[0.2em] text-(--color-brand-blue)">
            Client relationships
          </p>
          <h2
            id="client-register-heading"
            className="mt-4 font-display text-display-l font-semibold leading-[1.06] tracking-[-0.016em] text-balance text-(--color-ink)"
          >
            Client register
          </h2>
        </div>
        <p className="max-w-xl text-body leading-relaxed text-(--color-steel)">
          The organisations Airtech has engineered for, as listed in the company&rsquo;s own client
          records: hotels, hospitals, pharmaceutical plants, banks, embassies, factories and studios.
          Pick a sector, or search for a name.
        </p>
      </div>

      <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Client sectors"
          className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          {clientGroups.map((g) => {
            const active = !results && g.industrySlug === sector;
            return (
              <button
                key={g.industrySlug}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSector(g.industrySlug);
                  setQuery("");
                }}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
                  active
                    ? "border-(--color-brand-blue-vivid) bg-(--color-brand-blue-vivid) text-white"
                    : "border-(--color-line-strong) bg-(--color-paper) text-(--color-ink-soft) hover:border-(--color-brand-blue) hover:text-(--color-brand-blue)"
                )}
              >
                {g.label}
              </button>
            );
          })}
        </div>
        <label className="relative block w-full shrink-0 lg:w-64">
          <span className="sr-only">Search clients</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-(--color-steel-soft)"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <circle cx="9" cy="9" r="5.5" />
            <path d="m13.2 13.2 3.8 3.8" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clients"
            className="h-11 w-full rounded-full border border-(--color-line-strong) bg-(--color-paper) pl-10 pr-4 text-sm text-(--color-ink) placeholder:text-(--color-steel-soft) focus:border-(--color-brand-blue) focus:outline-none"
          />
        </label>
      </div>

      <div aria-live="polite" className="mt-10">
        {!results && statedScope && (
          <p className="mb-6 text-small text-(--color-steel)">
            Scope across {group.label.toLowerCase()}:{" "}
            <span className="font-medium text-(--color-ink)">{statedScope}</span>
          </p>
        )}
        {results && (
          <p className="mb-6 text-small text-(--color-steel)">
            {results.length} {results.length === 1 ? "match" : "matches"} for &ldquo;{query.trim()}&rdquo;
            {results.length > 0 && sharedScope && (
              <>
                {" "}· scope: <span className="font-medium text-(--color-ink)">{sharedScope}</span>
              </>
            )}
          </p>
        )}

        {logos.length > 0 && (
          <motion.ul
            key={`logos-${sector}`}
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="mb-10 flex flex-wrap gap-3"
          >
            {logos.map((c) => (
              <li
                key={c.logo}
                className="flex h-20 w-36 items-center justify-center border border-(--color-line) bg-white p-4 transition-colors hover:border-(--color-brand-blue-vivid)"
              >
                {/* Mixed supplied asset set — same contained chip as TrustedBy. */}
                <span className="relative block h-full w-full">
                  <Image
                    src={`/images/clients/${c.logo}`}
                    alt={c.name}
                    fill
                    sizes="112px"
                    className="object-contain"
                  />
                </span>
              </li>
            ))}
          </motion.ul>
        )}

        {list.length === 0 ? (
          <p className="py-10 text-center text-body text-(--color-steel)">
            No client by that name in the register.
          </p>
        ) : (
          <motion.ol
            key={results ? `q-${q}` : sector}
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: reduceMotion ? 0 : 0.015 } } }}
            className="grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:grid-cols-3"
          >
            {list.map((c, i) => {
              const slug = CASE_STUDY.get(norm(c.name));
              const body = (
                <>
                  <span className="w-7 shrink-0 font-mono text-[0.75rem] tabular-nums text-(--color-steel-soft) transition-colors group-hover:text-(--color-brand-blue)">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block text-body font-medium leading-snug text-(--color-ink)",
                        slug && "transition-colors group-hover:text-(--color-brand-blue)"
                      )}
                    >
                      {c.name}
                      {slug && (
                        <span
                          aria-hidden="true"
                          className="ml-1.5 inline-block text-(--color-brand-blue) transition-transform duration-300 group-hover:translate-x-0.5"
                        >
                          &rarr;
                        </span>
                      )}
                      {slug && <span className="sr-only"> (case study)</span>}
                    </span>
                    {(c.city || c.sectorLabel) && (
                      <span className="mt-0.5 block font-mono text-[0.75rem] uppercase tracking-[0.12em] text-(--color-steel-soft)">
                        {[c.city, c.sectorLabel].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </span>
                  {c.scope && !sharedScope && (
                    <span className="shrink-0 self-center rounded-full border border-(--color-line-strong) px-2 py-px font-mono text-[0.6875rem] font-medium uppercase tracking-[0.1em] text-(--color-steel)">
                      {c.scope}
                    </span>
                  )}
                </>
              );
              return (
                <motion.li
                  key={`${c.name}-${c.sectorLabel ?? ""}`}
                  variants={{
                    hidden: reduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 },
                    show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
                  }}
                  className="border-b border-(--color-line)"
                >
                  {slug ? (
                    <Link
                      href={`/projects/${slug}` as Route}
                      className="group flex items-baseline gap-4 py-3.5 outline-offset-2"
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className="group flex items-baseline gap-4 py-3.5">{body}</div>
                  )}
                </motion.li>
              );
            })}
          </motion.ol>
        )}
      </div>
    </section>
  );
}
