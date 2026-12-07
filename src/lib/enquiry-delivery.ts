import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";
import { intentOptions, projectStageOptions, type EnquiryInput } from "@/lib/enquiry";

/**
 * Where a website enquiry goes. Three independent channels, each switched
 * on by environment variables, so the destination is configuration rather
 * than code:
 *
 *   ENQUIRY_STORAGE_DIR   Save every enquiry (JSON + attachments) on the
 *                         server's disk. The safety net: nothing is lost
 *                         even if email or a webhook is down.
 *   SMTP_HOST (+ SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, ENQUIRY_TO)
 *                         Email the enquiry, attachments included, to
 *                         ENQUIRY_TO (default info@airtech.com.np) with
 *                         Reply-To set to the visitor.
 *   LEAD_WEBHOOK_URL      POST the enquiry as JSON (attachments base64) to
 *                         Zapier/Make/a CRM inbound hook.
 *
 * An enquiry counts as received when at least one configured channel
 * succeeds. With no channel configured, the live site refuses the
 * submission (and asks the visitor to email) rather than show a false
 * "received"; local development and Vercel previews accept it as a test.
 */

export interface EnquiryFile {
  filename: string;
  contentType: string;
  bytes: Buffer;
}

export type Lead = Omit<EnquiryInput, "website">;

export interface DeliveryResult {
  delivered: boolean;
  channels: { storage?: boolean; email?: boolean; webhook?: boolean };
  /** True when no channel is configured at all. */
  unconfigured: boolean;
}

const labelFor = (options: readonly { value: string; label: string }[], value?: string) =>
  options.find((o) => o.value === value)?.label ?? value;

/** Human-readable rows, in the order the form asks for them. */
function leadRows(lead: Lead): Array<[string, string]> {
  const rows: Array<[string, string | undefined]> = [
    ["Needs", lead.intent.map((v) => labelFor(intentOptions, v)).join(", ")],
    ["Name", lead.name],
    ["Company", lead.company],
    ["Designation", lead.designation],
    ["Email", lead.email],
    ["Phone", lead.phone],
    ["Project", lead.projectName],
    ["Location", lead.location],
    ["Sector", lead.industry],
    ["Stage", labelFor(projectStageOptions, lead.projectStage)],
    ["Budget", lead.budget],
    ["Message", lead.message],
  ];
  return rows.filter((r): r is [string, string] => Boolean(r[1] && r[1].trim()));
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Keep only a safe basename: no paths, no control characters, bounded length. */
function safeFilename(name: string, index: number) {
  const base = path.basename(name).replace(/[^\w.\- ()]+/g, "_").replace(/^\.+/, "").slice(-120);
  return `${String(index + 1).padStart(2, "0")}-${base || "attachment"}`;
}

async function saveToDisk(dir: string, id: string, lead: Lead, files: EnquiryFile[], submittedAt: string) {
  const day = submittedAt.slice(0, 10);
  const folder = path.join(dir, day.slice(0, 7), id);
  await mkdir(folder, { recursive: true, mode: 0o750 });
  const saved = await Promise.all(
    files.map(async (f, i) => {
      const name = safeFilename(f.filename, i);
      await writeFile(path.join(folder, name), f.bytes, { mode: 0o640 });
      return { file: name, originalName: f.filename, contentType: f.contentType, sizeBytes: f.bytes.length };
    })
  );
  await writeFile(
    path.join(folder, "enquiry.json"),
    JSON.stringify({ id, submittedAt, ...lead, attachments: saved }, null, 2),
    { mode: 0o640 }
  );
}

async function sendEmail(id: string, lead: Lead, files: EnquiryFile[], submittedAt: string) {
  const port = Number(process.env.SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });
  const rows = leadRows(lead);
  const needs = rows.find((r) => r[0] === "Needs")?.[1] ?? "Enquiry";
  const text = [
    `New enquiry from the Airtech website (${submittedAt}, ref ${id})`,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    files.length ? `${files.length} attachment(s) included.` : "No attachments.",
    "Reply to this email to answer the enquirer directly.",
  ].join("\n");
  const html = `<p>New enquiry from the Airtech website<br><small>${escapeHtml(submittedAt)} · ref ${escapeHtml(id)}</small></p>
<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${rows
    .map(
      ([k, v]) =>
        `<tr><th align="left" valign="top" style="border-bottom:1px solid #e4e8ec;color:#586470;white-space:nowrap">${escapeHtml(k)}</th><td style="border-bottom:1px solid #e4e8ec">${escapeHtml(v).replace(/\n/g, "<br>")}</td></tr>`
    )
    .join("")}</table>
<p style="font-family:Arial,sans-serif;font-size:13px;color:#586470">${files.length ? `${files.length} attachment(s) included.` : "No attachments."} Reply to this email to answer the enquirer directly.</p>`;
  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: process.env.ENQUIRY_TO || "info@airtech.com.np",
    replyTo: `"${lead.name.replace(/"/g, "")}" <${lead.email}>`,
    subject: `Website enquiry: ${lead.name}, ${lead.company} (${needs})`.slice(0, 200),
    text,
    html,
    attachments: files.map((f) => ({ filename: f.filename, content: f.bytes, contentType: f.contentType })),
  });
}

async function postWebhook(url: string, lead: Lead, files: EnquiryFile[], submittedAt: string) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(20_000),
    body: JSON.stringify({
      ...lead,
      attachments: files.map((f) => ({
        filename: f.filename,
        contentType: f.contentType,
        sizeBytes: f.bytes.length,
        contentBase64: f.bytes.toString("base64"),
      })),
      submittedAt,
      source: "airtech.com.np/contact",
    }),
  });
  if (!response.ok) throw new Error(`webhook responded ${response.status}`);
}

export async function deliverEnquiry(lead: Lead, files: EnquiryFile[]): Promise<DeliveryResult> {
  const submittedAt = new Date().toISOString();
  const id = `${submittedAt.replace(/[-:]/g, "").replace(/\..+/, "")}-${Math.random().toString(36).slice(2, 8)}`;
  const storageDir = process.env.ENQUIRY_STORAGE_DIR;
  const smtp = process.env.SMTP_HOST;
  const webhook = process.env.LEAD_WEBHOOK_URL;
  const channels: DeliveryResult["channels"] = {};

  // Disk first: if it works, the enquiry is safe whatever happens next.
  if (storageDir) {
    try {
      await saveToDisk(storageDir, id, lead, files, submittedAt);
      channels.storage = true;
    } catch (err) {
      channels.storage = false;
      console.error(`[enquiry ${id}] saving to disk failed`, err);
    }
  }
  const [email, hook] = await Promise.allSettled([
    smtp ? sendEmail(id, lead, files, submittedAt) : Promise.resolve(null),
    webhook ? postWebhook(webhook, lead, files, submittedAt) : Promise.resolve(null),
  ]);
  if (smtp) {
    channels.email = email.status === "fulfilled";
    if (email.status === "rejected") console.error(`[enquiry ${id}] email failed`, email.reason);
  }
  if (webhook) {
    channels.webhook = hook.status === "fulfilled";
    if (hook.status === "rejected") console.error(`[enquiry ${id}] webhook failed`, hook.reason);
  }

  const delivered = Object.values(channels).some(Boolean);
  console.info(`[enquiry ${id}] ${delivered ? "received" : "NOT delivered"}`, channels);
  return { delivered, channels, unconfigured: !storageDir && !smtp && !webhook };
}
