import { z } from "zod";
import { getVersion, sign } from "@/product/desk";
import { api } from "@/server/api";
import { extendShare, getShare } from "@/server/share";

export const POST = api(async ({ ws, params, body }) => {
  getVersion(ws, params.id!);
  const { role, print } = await body(z.object({ role: z.enum(["translator", "clinician"]), print: z.string().max(64) }));
  const no = sign(ws, params.id!, role, print).edition?.no ?? null, sheet = getVersion(ws, params.id!).sheet_id;
  // A printed code has to go on working, so the link gets two more years with every approval.
  if (no && getShare(ws, "sheet", sheet)) extendShare(ws, "sheet", sheet, 730);
  return { version: no };
});
