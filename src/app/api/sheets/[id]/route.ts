import { z } from "zod";
import { archiveSheet, editSheet, getSheet, linesOf, removeSheet, versionsOf, viewOf } from "@/product/desk";
import { api } from "@/server/api";

const Change = z.union([z.object({ text: z.string().max(60_000), was: z.string().max(40).optional() }), z.object({ archived: z.boolean() })]);
export const GET = api(({ ws, params }) => {
  const s = getSheet(ws, params.id!);
  return { id: s.id, title: s.title, updatedAt: s.updated_at, archived: !!s.archived_at, lines: linesOf(s), languages: versionsOf(ws, s.id).map((v) => { const st = viewOf(ws, v, s); return { id: v.id, lang: v.lang, step: st.step, print: st.print, rows: st.rows }; }) };
});
export const PATCH = api(async ({ ws, params, body }) => {
  getSheet(ws, params.id!);
  const c = await body(Change), s = "text" in c ? editSheet(ws, params.id!, c.text, c.was) : archiveSheet(ws, params.id!, c.archived);
  return { id: s.id, updatedAt: s.updated_at };
});
export const DELETE = api(({ ws, params }) => removeSheet(ws, params.id!));
