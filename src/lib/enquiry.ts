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

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);

export const enquirySchema = z.object({
  intent: z
    .array(z.enum(intentOptions.map((o) => o.value) as [string, ...string[]]))
    .min(1, "Choose at least one option to continue.")
    .max(intentOptions.length),
  name: text(120).min(2, "Enter your name."),
  company: text(160).min(1, "Enter your company or organisation."),
  designation: text(120).optional(),
  email: z.string().trim().max(254, "Keep this under 254 characters.").email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()\-]{6,20}$/, "Enter a phone number: 6 to 20 digits, with +, spaces, brackets or dashes if needed."),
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
 * The form step each field is asked on: 0 What you need, 1 Contact,
 * 2 Project. (The honeypot `website` is on none.)
 */
export const FIELD_STEP: Partial<Record<keyof EnquiryInput, number>> = {
  intent: 0,
  name: 1,
  company: 1,
  designation: 1,
  email: 1,
  phone: 1,
  projectName: 2,
  location: 2,
  industry: 2,
  projectStage: 2,
  budget: 2,
  message: 2,
};

/**
 * Field errors for one form step, from the same schema the server action
 * enforces. Checking each step against the server's rules means a step
 * can't pass in the browser and then fail on Send (2026-12-14: a phone
 * like "01-5319999 ext 12" or a 6000-character message used to get as far
 * as Send and then show only "check the earlier steps").
 */
export function stepErrors(input: EnquiryInput, step: number): Record<string, string> {
  const result = enquirySchema.safeParse(input);
  if (result.success) return {};
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0]) as keyof EnquiryInput;
    if (FIELD_STEP[field] === step && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}

/** The first step with an invalid field, or -1 when every step is valid. */
export function firstInvalidStep(input: EnquiryInput): number {
  for (const step of [0, 1, 2]) if (Object.keys(stepErrors(input, step)).length) return step;
  return -1;
}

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
