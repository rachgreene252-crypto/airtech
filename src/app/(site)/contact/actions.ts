"use server";

import {
  enquirySchema,
  isAllowedAttachment,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENT_FILES,
  type EnquiryInput,
} from "@/lib/enquiry";
import { deliverEnquiry } from "@/lib/enquiry-delivery";

export interface SubmitEnquiryResult {
  ok: boolean;
  error?: string;
}

const FALLBACK_ERROR =
  "We couldn't send your enquiry just now. Please email info@airtech.com.np or call +977-1-4219999 and we'll pick it up from there.";

/**
 * Validates a project enquiry and hands it to src/lib/enquiry-delivery.ts,
 * which saves it on the server and/or emails it and/or posts it to a
 * webhook, depending on which of those are configured.
 *
 * "Live" means a production build that is not a Vercel preview: there, an
 * enquiry that reached no channel is reported as failed so the visitor is
 * told to email instead of being shown a false "received".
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

  const attachments = await Promise.all(
    files.map(async (file) => ({
      filename: file.name,
      contentType: file.type || "application/octet-stream",
      bytes: Buffer.from(await file.arrayBuffer()),
    }))
  );

  try {
    const result = await deliverEnquiry(lead, attachments);
    if (result.delivered) return { ok: true };

    const isLive = process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview";
    if (result.unconfigured && !isLive) {
      // Local development or a preview deployment: accept as a test.
      console.info("[enquiry] no delivery channel configured; test enquiry accepted", {
        intent: lead.intent,
        attachments: files.length,
      });
      return { ok: true };
    }
    if (result.unconfigured) console.error("[enquiry] no delivery channel configured on the live site; enquiry not delivered.");
    return { ok: false, error: FALLBACK_ERROR };
  } catch (err) {
    console.error("[enquiry] delivery failed", err);
    return { ok: false, error: FALLBACK_ERROR };
  }
}
