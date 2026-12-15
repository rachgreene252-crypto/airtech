"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import {
  ATTACHMENT_EXTENSIONS,
  enquirySchema,
  firstInvalidStep,
  intentOptions,
  isAllowedAttachment,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENT_FILES,
  projectStageOptions,
  stepErrors,
  type EnquiryInput,
} from "@/lib/enquiry";
import { submitEnquiry } from "@/app/(site)/contact/actions";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { Industry } from "@/content/types";

// What you need -> Contact -> Project -> Documents -> Done. Step 0 is a
// multi-select checkbox group (spec §8.2) — a project can span more than
// one discipline, so a single radio choice was under-representing what
// visitors actually needed to tell Airtech.
const STEPS = ["What you need", "Contact", "Project", "Documents", "Done"] as const;

const emptyForm: EnquiryInput = {
  intent: [],
  name: "",
  company: "",
  designation: "",
  email: "",
  phone: "",
  projectName: "",
  location: "",
  industry: "",
  projectStage: "",
  budget: "",
  website: "",
  message: "",
};

/**
 * Reads `?need=` (e.g. `amc-service` from the Service & Support page) and
 * pre-ticks that option. Needs a <Suspense> boundary; the page passes the
 * plain form as the static fallback.
 */
export function EnquiryFormFromUrl({ industries }: { industries: Industry[] }) {
  const need = useSearchParams().getAll("need").filter((v) => intentOptions.some((o) => o.value === v));
  return <EnquiryForm industries={industries} initialIntent={need} />;
}

export function EnquiryForm({ industries, initialIntent = [] }: { industries: Industry[]; initialIntent?: string[] }) {
  const [step, setStep] = useState(0);
  // Options pre-ticked from the URL (e.g. AMC from Service & Support) are
  // listed first so they are visible without scrolling on a phone. Ordered
  // once from the initial selection, so options never jump while toggling.
  const initialKey = initialIntent.join(",");
  const orderedOptions = useMemo(() => {
    const pre = initialKey ? initialKey.split(",") : [];
    return [...intentOptions].sort((a, b) => Number(pre.includes(b.value)) - Number(pre.includes(a.value)));
  }, [initialKey]);
  const [form, setForm] = useState<EnquiryInput>({ ...emptyForm, intent: initialIntent });
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const formTopRef = useRef<HTMLDivElement>(null);
  // Set the moment Send is pressed. `disabled={isPending}` only takes effect
  // after React re-renders, so clicks landing before that (a fast
  // double-tap, a script) could otherwise send the enquiry more than once.
  const sendingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function update<K extends keyof EnquiryInput>(key: K, value: EnquiryInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function toggleIntent(value: string) {
    setForm((f) => ({
      ...f,
      intent: f.intent.includes(value) ? f.intent.filter((v) => v !== value) : [...f.intent, value],
    }));
  }

  function goToStep(next: number) {
    setStep(next);
    formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Same rules as the server action (src/lib/enquiry.ts), so a step that
  // passes here can't be rejected on Send.
  function validateStep(current: number): boolean {
    const nextErrors = stepErrors(form, current);
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleNext() {
    if (!validateStep(step)) return;
    goToStep(step + 1);
  }

  function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    const incoming = Array.from(list);
    const combined = [...files, ...incoming];
    const rejected = incoming.find((f) => !isAllowedAttachment(f.name));
    if (rejected) {
      setFileError(`"${rejected.name}" can't be attached. Use PDF, CAD (DWG/DXF), image, Office or ZIP files.`);
      return;
    }
    if (combined.length > MAX_ATTACHMENT_FILES) {
      setFileError(`Attach up to ${MAX_ATTACHMENT_FILES} files. Email any others directly.`);
      return;
    }
    const totalBytes = combined.reduce((sum, f) => sum + f.size, 0);
    if (totalBytes > MAX_ATTACHMENT_BYTES) {
      setFileError("Total attachments must stay under 4MB. Remove a file or email larger drawings to info@airtech.com.np.");
      return;
    }
    setFileError(null);
    setFiles(combined);
  }

  function removeFile(index: number) {
    setFiles((f) => f.filter((_, i) => i !== index));
    setFileError(null);
  }

  function handleSubmit() {
    if (sendingRef.current) return;
    const parsed = enquirySchema.safeParse(form);
    if (!parsed.success) {
      // Take them to the step with the problem, with the field marked.
      const bad = firstInvalidStep(form);
      if (bad >= 0) {
        setErrors(stepErrors(form, bad));
        goToStep(bad);
        return;
      }
      setSubmitError("Please check the earlier steps: some required details are missing.");
      return;
    }
    setSubmitError(null);
    sendingRef.current = true;
    startTransition(async () => {
      try {
        const result = await submitEnquiry(parsed.data, files);
        if (result.ok) {
          goToStep(4);
        } else {
          setSubmitError(result.error ?? "Something went wrong. Please try again, email info@airtech.com.np or call +977-1-5319999.");
        }
      } catch {
        // Network failure or a rejected request: keep what they typed.
        setSubmitError("We couldn't send your enquiry just now. Please try again, email info@airtech.com.np or call +977-1-5319999.");
      } finally {
        sendingRef.current = false;
      }
    });
  }

  return (
    <div ref={formTopRef} className="scroll-mt-28">
      {/* Honeypot: off-screen and skipped by keyboard and screen readers;
          bots that fill every field reveal themselves. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Leave this field empty
          <input
            type="text"
            name="enq_ref_x7"
            tabIndex={-1}
            autoComplete="off"
            value={form.website ?? ""}
            onChange={(e) => update("website", e.target.value)}
          />
        </label>
      </div>
      {/* Below md: a compact "Step N of 5" line with a progress bar (the
          five-label row wrapped onto two lines at 390px). md+: full row. */}
      <div className="mb-8 md:hidden">
        <p className="font-mono text-[0.75rem] uppercase tracking-[0.12em] text-(--color-steel)">
          Step {step + 1} of {STEPS.length} <span aria-hidden="true">·</span>{" "}
          <span className="text-(--color-ink)">{STEPS[step]}</span>
        </p>
        <div
          className="mt-2.5 h-0.5 w-full bg-(--color-line)"
          role="progressbar"
          aria-label="Enquiry progress"
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={step + 1}
        >
          <div
            className="h-full bg-(--color-brand-blue) transition-[width] duration-300"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>
      <ol className="mb-10 hidden flex-wrap gap-x-5 gap-y-2 font-mono text-[0.75rem] uppercase tracking-[0.12em] md:flex">
        {STEPS.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={cn(
              "flex items-center gap-2",
              i === step ? "text-(--color-ink)" : "text-(--color-steel-soft)"
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex h-6 w-6 items-center justify-center border text-[0.75rem]",
                i === step
                  ? "border-(--color-brand-blue) text-(--color-brand-blue)"
                  : i < step
                    ? "border-(--color-brand-blue) bg-(--color-brand-blue) text-white"
                    : "border-(--color-line-strong)"
              )}
            >
              {i < step ? "✓" : i + 1}
            </span>
            {label}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <fieldset>
          <legend className="font-display text-2xl font-semibold mb-6">What do you need?</legend>
          <div
            role="group"
            aria-label="What do you need"
            aria-describedby={errors.intent ? "enq-intent-error" : undefined}
            className={cn(errors.intent && "border border-[#B42318]")}
          >
            {orderedOptions.map((opt) => {
              const checked = form.intent.includes(opt.value);
              return (
                <label
                  key={opt.value}
                  className={cn(
                    "group flex min-h-14 cursor-pointer items-center gap-4 border-t border-(--color-line) py-4 pl-4 text-body transition-colors first:border-t-0 hover:bg-(--color-paper-raised)",
                    checked && "border-l-2 border-l-(--color-brand-blue) bg-(--color-paper-raised)"
                  )}
                >
                  <input
                    type="checkbox"
                    name="intent"
                    value={opt.value}
                    checked={checked}
                    onChange={() => toggleIntent(opt.value)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center border transition-colors",
                      checked
                        ? "border-(--color-brand-blue) bg-(--color-brand-blue)"
                        : "border-(--color-line-strong) group-hover:border-(--color-brand-blue)"
                    )}
                  >
                    {checked && <span className="h-2 w-2 bg-white" />}
                  </span>
                  {opt.label}
                </label>
              );
            })}
          </div>
          {errors.intent && <ErrorMessage id="enq-intent-error" className="mt-3">{errors.intent}</ErrorMessage>}
          <div className="mt-8">
            <Button type="button" onClick={handleNext} size="lg">
              Continue
            </Button>
          </div>
        </fieldset>
      )}

      {step === 1 && (
        <fieldset>
          <legend className="font-display text-2xl font-semibold mb-6">Your details</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="Full name" id="enq-name" error={errors.name}>
              <input
                {...controlProps("enq-name", errors.name)}
                type="text"
                name="name"
                autoComplete="name"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
              />
            </Field>
            <Field label="Company / organisation" id="enq-company" error={errors.company}>
              <input
                {...controlProps("enq-company", errors.company)}
                type="text"
                name="organization"
                autoComplete="organization"
                value={form.company}
                onChange={(e) => update("company", e.target.value)}
              />
            </Field>
            <Field label="Designation" id="enq-designation" optional error={errors.designation}>
              <input
                {...controlProps("enq-designation", errors.designation)}
                type="text"
                name="designation"
                autoComplete="organization-title"
                value={form.designation}
                onChange={(e) => update("designation", e.target.value)}
              />
            </Field>
            <Field label="Email" id="enq-email" error={errors.email}>
              <input
                {...controlProps("enq-email", errors.email)}
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
              />
            </Field>
            <Field label="Phone" id="enq-phone" error={errors.phone}>
              <input
                {...controlProps("enq-phone", errors.phone)}
                type="tel"
                name="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
              />
            </Field>
          </div>
          <StepNav onBack={() => goToStep(0)} onNext={handleNext} />
        </fieldset>
      )}

      {step === 2 && (
        <fieldset>
          <legend className="font-display text-2xl font-semibold mb-6">Project details</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="Project name" id="enq-project-name" optional error={errors.projectName}>
              <input
                {...controlProps("enq-project-name", errors.projectName)}
                name="projectName"
                autoComplete="off"
                type="text"
                value={form.projectName}
                onChange={(e) => update("projectName", e.target.value)}
              />
            </Field>
            <Field label="Location" id="enq-location" optional error={errors.location}>
              <input
                {...controlProps("enq-location", errors.location)}
                name="location"
                autoComplete="off"
                type="text"
                value={form.location}
                onChange={(e) => update("location", e.target.value)}
              />
            </Field>
            <Field label="Industry" id="enq-industry" optional>
              <select
                {...controlProps("enq-industry")}
                name="industry"
                autoComplete="off"
                value={form.industry}
                onChange={(e) => update("industry", e.target.value)}
              >
                <option value="">Select an industry</option>
                {industries.map((i) => (
                  <option key={i.slug} value={i.slug}>
                    {i.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Project stage" id="enq-stage" optional>
              <select
                {...controlProps("enq-stage")}
                name="projectStage"
                autoComplete="off"
                value={form.projectStage}
                onChange={(e) => update("projectStage", e.target.value)}
              >
                <option value="">Select a stage</option>
                {projectStageOptions.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Budget" id="enq-budget" optional error={errors.budget}>
              <input
                {...controlProps("enq-budget", errors.budget)}
                name="budget"
                autoComplete="off"
                type="text"
                value={form.budget}
                onChange={(e) => update("budget", e.target.value)}
                placeholder="Approximate range, if known"
              />
            </Field>
          </div>
          <div className="mt-5">
            <Field label="Requirements" id="enq-message" optional error={errors.message}>
              <textarea
                {...controlProps("enq-message", errors.message)}
                name="message"
                autoComplete="off"
                rows={4}
                value={form.message}
                onChange={(e) => update("message", e.target.value)}
                placeholder="Scope, timeline, or any specific technical constraints."
              />
            </Field>
          </div>
          <StepNav onBack={() => goToStep(1)} onNext={handleNext} />
        </fieldset>
      )}

      {step === 3 && (
        <fieldset>
          <legend className="font-display text-2xl font-semibold mb-6">Documents</legend>
          <p className="text-sm text-(--color-steel)">
            Drawings, specifications or any reference documents (optional, up to 5 files and 4MB in total: PDF, DWG/DXF, images, Office or ZIP).
          </p>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-5 flex min-h-14 w-full items-center justify-center border border-dashed border-(--color-line-strong) py-8 text-sm text-(--color-steel) hover:border-(--color-brand-blue) hover:text-(--color-brand-blue) transition-colors"
          >
            Click to attach files
          </button>
          <input
            ref={fileInputRef}
            type="file"
            name="attachments"
            multiple
            accept={ATTACHMENT_EXTENSIONS.join(",")}
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
            className="sr-only"
          />

          {fileError && <ErrorMessage className="mt-3">{fileError}</ErrorMessage>}

          {files.length > 0 && (
            <ul className="mt-5">
              {files.map((file, i) => (
                <li
                  key={`${file.name}-${i}`}
                  className="flex items-center justify-between gap-4 border-t border-(--color-line) py-3 text-sm first:border-t-0"
                >
                  <span className="truncate text-(--color-ink)">{file.name}</span>
                  <span className="shrink-0 text-(--color-steel)">{formatBytes(file.size)}</span>
                  <button
                    type="button"
                    onClick={() => removeFile(i)}
                    className="shrink-0 font-mono text-[0.75rem] font-medium uppercase tracking-[0.22em] text-(--color-brand-blue) hover:underline"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}

          {submitError && <ErrorMessage className="mt-4">{submitError}</ErrorMessage>}
          <div className="mt-8 flex gap-4">
            <Button type="button" variant="secondary" onClick={() => goToStep(2)}>
              Back
            </Button>
            <Button type="button" onClick={handleSubmit} disabled={isPending} size="lg">
              {isPending ? "Sending…" : "Send enquiry"}
            </Button>
          </div>
        </fieldset>
      )}

      {step === 4 && (
        <div className="border-t border-(--color-line) pt-10 text-center">
          <p className="font-mono text-[0.75rem] font-medium uppercase tracking-[0.22em] text-(--color-brand-blue)">Enquiry received</p>
          <h2 className="mt-4 font-display text-3xl font-semibold">
            Thanks, {form.name.split(" ")[0] || "there"}.
          </h2>
          <p className="mt-3 text-(--color-steel) max-w-md mx-auto">
            Our engineering team will review your enquiry and get back to you.
          </p>
        </div>
      )}
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const inputClass =
  "w-full border border-(--color-line-strong) bg-(--color-paper-raised) px-3.5 py-2.5 text-(--color-ink) focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-(--color-brand-blue)";

/** id, error state (aria-invalid + red border) and the aria-describedby
 * link to the field's error message, for one form control. */
function controlProps(id: string, error?: string) {
  return {
    id,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
    className: cn(inputClass, error && "border-[#B42318]"),
  };
}

function Field({
  label,
  id,
  optional,
  error,
  children,
}: {
  label: string;
  id: string;
  optional?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block font-sans text-label font-medium text-(--color-steel) mb-1.5">
        {label} {optional && <span className="text-(--color-steel)">(optional)</span>}
      </label>
      {children}
      {error && (
        <ErrorMessage id={`${id}-error`} className="mt-1.5">
          {error}
        </ErrorMessage>
      )}
    </div>
  );
}

/** Validation / submit error: red (#B42318, 6.5:1 on white) with an icon so
 * it can't be mistaken for blue help text. */
function ErrorMessage({ id, className, children }: { id?: string; className?: string; children: React.ReactNode }) {
  return (
    <p id={id} role="alert" className={cn("flex items-start gap-1.5 text-sm text-[#B42318]", className)}>
      <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-[0.2em] h-3.5 w-3.5 shrink-0" fill="currentColor">
        <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm-.75 3.5h1.5v4.75h-1.5V4.5Zm.75 7.5a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Z" />
      </svg>
      <span>{children}</span>
    </p>
  );
}

function StepNav({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  return (
    <div className="mt-8 flex gap-4">
      <Button type="button" variant="secondary" onClick={onBack}>
        Back
      </Button>
      <Button type="button" onClick={onNext} size="lg">
        Continue
      </Button>
    </div>
  );
}
