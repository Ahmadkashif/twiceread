import { z } from "zod";
import { getVersion, removeLanguage, setFlags, viewFor, writeLines } from "@/product/desk";
import { api } from "@/server/api";

const Change = z.object({ lines: z.record(z.string().max(40), z.string().max(3000)).optional(), machine: z.boolean().optional(), spokenOnly: z.boolean().optional() });
export const GET = api(({ ws, params }) => { const v = getVersion(ws, params.id!); return { id: v.id, lang: v.lang, ...viewFor(ws, v) }; });
export const PATCH = api(async ({ ws, params, body }) => {
  getVersion(ws, params.id!);
  const { lines, ...flags } = await body(Change);
  if (lines) writeLines(ws, params.id!, lines);
  if (flags.machine !== undefined || flags.spokenOnly !== undefined) setFlags(ws, params.id!, flags);
  return viewFor(ws, getVersion(ws, params.id!));
});
export const DELETE = api(({ ws, params }) => removeLanguage(ws, params.id!));
