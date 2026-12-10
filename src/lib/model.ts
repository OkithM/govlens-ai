import { z } from "zod";
export const languages = ["en", "si", "ta"] as const;
export type Lang = (typeof languages)[number];
export const phrase = z.object({
  en: z.string(),
  si: z.string(),
  ta: z.string(),
});
export const tri = (en: string, si: string, ta: string) => ({ en, si, ta });
export const field = z.object({
  label: phrase,
  original: z.string(),
  question: phrase,
  hint: phrase,
  page: z.number().int().positive(),
  kind: z.enum(["text", "date", "email", "choice", "multiline"]),
  identity: z.enum([
    "fullName",
    "surname",
    "givenNames",
    "birthDate",
    "nic",
    "passport",
    "address",
    "nationality",
    "other",
  ]),
  required: z.boolean(),
  options: z.array(phrase),
  pdfName: z.string(),
});
const evidence = z.object({ text: phrase, page: z.number().int().positive() });
export const guide = z.object({
  title: phrase,
  summary: phrase,
  readable: z.boolean(),
  fields: z.array(field),
  attachments: z.array(evidence),
  steps: z.array(evidence),
  uncertainties: z.array(phrase),
});
export type Guide = z.infer<typeof guide>;
export type Field = z.infer<typeof field>;
export const limit = 12 * 1024 * 1024;
export function signature(b: Uint8Array) {
  if ([37, 80, 68, 70, 45].every((n, i) => b[i] === n))
    return "application/pdf";
  if ([255, 216, 255].every((n, i) => b[i] === n)) return "image/jpeg";
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => b[i] === n))
    return "image/png";
  return "";
}
