import { z } from "zod";

export const intentOptions = [
  { value: "hvac", label: "HVAC" },
  { value: "electrical", label: "Electrical" },
  { value: "plumbing", label: "Public Health Engineering (PHE)" },
  { value: "fire", label: "Fire Fighting & Fire Protection" },
  { value: "elv", label: "Extra Low-Voltage (ELV)" },
  { value: "bms", label: "BMS / Systems Integration" },
  { value: "full-mep", label: "Full MEP / integrated delivery" },
  { value: "amc-service", label: "AMC / Service & Support" },
] as const;

export const projectStageOptions = [
  { value: "planning", label: "Planning / concept" },
  { value: "design", label: "Design" },
  { value: "tender", label: "Tender / procurement" },
  { value: "construction", label: "Under construction" },
  { value: "operational", label: "Operational (existing building)" },
] as const;

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`);

export const enquirySchema = z.object({
  intent: z
    .array(z.enum(intentOptions.map((o) => o.value) as [string, ...string[]]))
    .min(1, "Choose at least one option.")
    .max(intentOptions.length),
  name: text(120).min(2, "Enter your name"),
  company: text(160).min(1, "Enter your company or organisation"),
  designation: text(120).optional(),
  email: z.string().trim().max(254).email("Enter a valid email"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()\-]{6,20}$/, "Enter a valid phone number"),
  projectName: text(200).optional(),
  location: text(200).optional(),
  industry: text(120).optional(),
  projectStage: text(60).optional(),
  budget: text(120).optional(),
  message: text(5000).optional(),
  /** Honeypot: hidden from people, filled in by bots. */
  website: z.string().max(500).optional(),
});

/**
 * Vercel Functions reject request bodies over 4.5MB, so attachments are
 * capped at 4MB in total (the rest of the multipart body is small).
 */
export const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
export const MAX_ATTACHMENT_FILES = 5;
export const ATTACHMENT_EXTENSIONS = [".pdf", ".dwg", ".dxf", ".jpg", ".jpeg", ".png", ".xlsx", ".xls", ".docx", ".doc", ".zip"];

export function isAllowedAttachment(name: string) {
  const lower = name.toLowerCase();
  return ATTACHMENT_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export type EnquiryInput = z.infer<typeof enquirySchema>;
