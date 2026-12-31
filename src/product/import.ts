import { strFromU8, unzipSync } from "fflate";
import { Oops } from "../server/errors.ts";

const MAX = 20e6;
const plain = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, "&");
/** The words of a Word file: headings and bullets keep their mark, deleted text stays out. Pictures and layout are left behind. */
export function docxText(bytes: Uint8Array): string {
  let xml: string;
  try {
    const f = unzipSync(bytes, { filter: (x) => { if (x.name !== "word/document.xml") return false; if (x.originalSize > MAX) throw new Oops(413, "That Word file is too long."); return true; } })["word/document.xml"];
    if (!f) throw new Error("no document"); xml = strFromU8(f);
  } catch (e) { if (e instanceof Oops) throw e; throw new Oops(415, "We couldn't read that Word file. Save it again as .docx, or paste the text."); }
  xml = xml.replace(/<mc:Fallback[\s\S]*?<\/mc:Fallback>/g, "").replace(/<w:del [\s\S]*?<\/w:del>/g, "");
  const out: string[] = [];
  for (const [p] of xml.matchAll(/<w:p[ >](?:(?!<w:p[ >])[\s\S])*?<\/w:p>/g)) {
    const text = [...p.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:(tab|br|cr)(?: [^>]*)?\/>|<w:noBreakHyphen\/>/g)].map((m) => (m[1] !== undefined ? plain(m[1]) : m[2] === "tab" ? " " : m[2] ? "\n" : "-")).join("").trim();
    if (!text) continue;
    out.push(`${out.length && /<w:pStyle w:val="(?:Heading|Title|Subtitle)/i.test(p) ? "# " : /<w:numPr>/.test(p) || /<w:pStyle w:val="List/i.test(p) ? "- " : ""}${text}`);
  }
  if (!out.length) throw new Oops(415, "There are no words in that file. A scanned page has to be typed first.");
  return out.join("\n");
}

/** Rows of a CSV or tab file, with quoted cells. */
export function rows(text: string): string[][] {
  const t = text.replace(/^\ufeff/, ""), sep = (t.split("\n")[0]!.match(/\t/g)?.length ?? 0) > 0 ? "\t" : (t.split("\n")[0]!.match(/;/g)?.length ?? 0) > (t.split("\n")[0]!.match(/,/g)?.length ?? 0) ? ";" : ",";
  const out: string[][] = [[]]; let cell = "", quoted = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i]!;
    if (quoted) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"' && !cell) quoted = true;
    else if (c === sep) { out.at(-1)!.push(cell); cell = ""; }
    else if (c === "\n") { out.at(-1)!.push(cell.replace(/\r$/, "")); cell = ""; out.push([]); }
    else cell += c;
  }
  out.at(-1)!.push(cell.replace(/\r$/, ""));
  return out.filter((r) => r.some((c) => c.trim()));
}
