"use server";

import {
  enquirySchema,
  isAllowedAttachment,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENT_FILES,
  type EnquiryInput,
} from "@/lib/enquiry";

export interface SubmitEnquiryResult {
  ok: boolean;
  error?: string;
}

const FALLBACK_ERROR =
  "We couldn't send your enquiry just now. Please email info@airtech.com.np and we'll pick it up from there.";

/**
 * Delivers a qualified enquiry, including any attached drawings/documents.
 * No CRM/email provider has been confirmed by Airtech yet (see
 * docs/OPEN_DECISIONS.md #7) — rather than hardcode a specific vendor SDK,
 * this posts to a generic LEAD_WEBHOOK_URL if one is configured (works with
 * Zapier/Make/a custom endpoint/email-via-webhook services alike), with
 * attachments forwarded as base64 in the same JSON payload — the
 * interoperable shape for a generic inbound webhook. Until LEAD_WEBHOOK_URL
 * is set, submissions (and attachment metadata only, not file bytes, to
 * keep server logs small) are logged server-side.
 *
 * This does not persist files anywhere — there is no storage backend yet
 * (Supabase Storage is the planned destination, see
 * architecture-supabase-migration in project memory, still gated on the
 * client decision form). Once that lands, this should write to a
 * `enquiry-attachments` bucket instead of/as well as forwarding to the
 * webhook.
 */
export async function submitEnquiry(input: EnquiryInput, files: File[]): Promise<SubmitEnquiryResult> {
  const parsed = enquirySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Please check the highlighted fields." };
  }

  // Honeypot filled in: a bot. Pretend success, deliver nothing.
  if (parsed.data.website) return { ok: true };
  const lead = { ...parsed.data };
  delete lead.website;

  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
  if (totalBytes > MAX_ATTACHMENT_BYTES || files.length > MAX_ATTACHMENT_FILES) {
    return { ok: false, error: "Attachments are too large. Please keep them under 4MB in total (5 files at most), or email larger drawings directly." };
  }
  if (!files.every((f) => isAllowedAttachment(f.name))) {
    return { ok: false, error: "Please attach PDF, CAD (DWG/DXF), image, Office or ZIP files only." };
  }

  const webhookUrl = process.env.LEAD_WEBHOOK_URL;

  // Never tell a visitor their enquiry was received when it went nowhere.
  // Outside production (local dev, previews) the lead is logged without
  // personal details so the form can still be exercised.
  if (!webhookUrl) {
    if (process.env.VERCEL_ENV === "production") {
      console.error("[enquiry] LEAD_WEBHOOK_URL is not set in production; enquiry not delivered.");
      return { ok: false, error: FALLBACK_ERROR };
    }
    console.info("[enquiry] LEAD_WEBHOOK_URL not configured; test enquiry accepted", {
      intent: lead.intent,
      attachments: files.length,
    });
    return { ok: true };
  }

  try {
    const attachments = await Promise.all(
      files.map(async (file) => ({
        filename: file.name,
        contentType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        contentBase64: Buffer.from(await file.arrayBuffer()).toString("base64"),
      }))
    );

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        ...lead,
        attachments,
        submittedAt: new Date().toISOString(),
        source: "airtech.com.np/contact",
      }),
    });
    if (!response.ok) {
      console.error("Lead webhook responded with", response.status);
      return { ok: false, error: FALLBACK_ERROR };
    }
  } catch (err) {
    console.error("Lead webhook delivery failed", err);
    return { ok: false, error: FALLBACK_ERROR };
  }

  return { ok: true };
}
