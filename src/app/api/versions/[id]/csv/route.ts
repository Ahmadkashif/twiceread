import { language } from "@/engine/languages";
import { getSheet, getVersion, linesOf, workOf, writeLines } from "@/product/desk";
import { rows } from "@/product/import";
import { api, download, form } from "@/server/api";
import { Oops } from "@/server/errors";
import { csv } from "@/server/export";

/** For a translator outside the clinic: the English in one column, the translation in the next. */
export const GET = api(({ ws, params }) => {
  const v = getVersion(ws, params.id!), s = getSheet(ws, v.sheet_id), w = workOf(v);
  return download(`\ufeff${csv(["line", "English", "Translation"], linesOf(s).map((l) => ({ line: l.id, English: l.text, Translation: w.lines[l.id] ?? "" })))}`, `${s.title} - ${language(v.lang).name}.csv`, "text/csv; charset=utf-8");
});
const same = (a: string, b: string) => a.replace(/^'(?=[=+\-@])/, "").replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();
export const POST = api(async ({ ws, req, params }) => {
  const v = getVersion(ws, params.id!), lines = linesOf(getSheet(ws, v.sheet_id)), f = (await form(req)).get("file");
  if (!(f instanceof File) || !f.size) throw new Oops(400, "Choose the file first.");
  let text: string; try { text = new TextDecoder("utf-8", { fatal: true }).decode(await f.arrayBuffer()); } catch { throw new Oops(415, "Save the file as CSV UTF-8 and try again. Otherwise accents and characters get lost."); }
  const all = rows(text), take: Record<string, string> = {}, skipped: string[] = [];
  if (all[0]?.[0]?.trim().toLowerCase() !== "line" || all[0].length < 3) throw new Oops(400, "Use the file you downloaded here. It has three columns: line, English, Translation.");
  for (const [id = "", english = "", other = ""] of all.slice(1)) {
    const l = lines.find((x) => x.id === id.trim());
    if (!l || !same(english, l.text)) skipped.push(english || id); else if (other.trim()) take[l.id] = other.replace(/^'(?=[=+\-@])/, "");
  }
  if (Object.keys(take).length) writeLines(ws, v.id, take);
  return { taken: Object.keys(take).length, skipped };
});
