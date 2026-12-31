import { z } from "zod";
import { getVersion, tick, viewFor } from "@/product/desk";
import { api } from "@/server/api";

export const POST = api(async ({ ws, params, body }) => {
  getVersion(ws, params.id!);
  const { line, pair, on } = await body(z.object({ line: z.string().max(40), pair: z.string().max(64), on: z.boolean() }));
  return viewFor(ws, tick(ws, params.id!, line, pair, on));
});
