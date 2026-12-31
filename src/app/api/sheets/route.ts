import { z } from "zod";
import { addSheet, overview } from "@/product/desk";
import { api } from "@/server/api";

export const GET = api(({ ws }) => ({ sheets: overview(ws).map(({ sheet, versions }) => ({ id: sheet.id, title: sheet.title, languages: versions.map(({ v, st, last }) => ({ id: v.id, lang: v.lang, step: st.step, version: last?.no ?? null })) })) }));
export const POST = api(async ({ ws, body }) => { const { text } = await body(z.object({ text: z.string().max(60_000) })); return { id: addSheet(ws, text).id }; });
