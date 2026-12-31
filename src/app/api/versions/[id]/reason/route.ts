import { z } from "zod";
import { getVersion, settle, viewFor } from "@/product/desk";
import { api } from "@/server/api";

export const POST = api(async ({ ws, params, body }) => {
  getVersion(ws, params.id!);
  const { line, pair, why } = await body(z.object({ line: z.string().max(40), pair: z.string().max(64), why: z.string().max(500) }));
  return viewFor(ws, settle(ws, params.id!, line, pair, why));
});
