import { z } from "zod";
import { addLanguage, getSheet } from "@/product/desk";
import { api } from "@/server/api";

export const POST = api(async ({ ws, params, body }) => {
  getSheet(ws, params.id!);
  const { lang } = await body(z.object({ lang: z.string().max(8) })), v = addLanguage(ws, params.id!, lang);
  return { id: v.id, url: `/app/sheets/${params.id}/${lang}` };
});
