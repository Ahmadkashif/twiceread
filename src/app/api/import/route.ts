import { docxText } from "@/product/import";
import { api, form } from "@/server/api";
import { Oops } from "@/server/errors";

/** Reads a handout into plain text for the edit box. Nothing is stored. */
export const POST = api(async ({ req }) => {
  const f = (await form(req)).get("file");
  if (!(f instanceof File) || !f.size) throw new Oops(400, "Choose a file first.");
  const bytes = new Uint8Array(await f.arrayBuffer());
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return { text: docxText(bytes) };
  if (/\.(pdf|doc|rtf)$/i.test(f.name) || bytes.includes(0)) throw new Oops(415, "We read Word files (.docx) and plain text (.txt). For anything else, copy the text and paste it.");
  try { return { text: new TextDecoder("utf-8", { fatal: true }).decode(bytes).replace(/^\ufeff/, "") }; } catch { throw new Oops(415, "That file isn't plain text. Paste the words instead."); }
});
