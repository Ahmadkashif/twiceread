import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SheetView } from "@/client/sheet-view";
import { language } from "@/engine/languages";
import { type EditionRow, getSheet, getVersion, liveNow, type Printed, viewOf } from "@/product/desk";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Earlier version" };
/** One approved version as it was signed. Nothing here can be changed. */
export default async function Page({ params }: PageProps<"/app/versions/[id]">) {
  const ws = await pageWorkspace(), { id } = await params, e = ws.data.find<EditionRow>("edition", id); if (!e) notFound();
  const c = JSON.parse(e.content) as Printed, l = language(e.lang), s = getSheet(ws, e.sheet_id), v = getVersion(ws, e.version_id), now = liveNow(ws, v, s) && viewOf(ws, v, s).print === e.print, en = e.lang === "en";
  return (
    <>
      <p className="back"><Link href={en ? `/app/sheets/${s.id}` : `/app/sheets/${s.id}/${e.lang}`}>Back to the sheet</Link></p>
      <p className="note">{l.name}, version {e.no}, approved {e.created_at.slice(0, 10)}. {now ? "Patients can open this version now." : "Patients can't open this version any more. It is kept as a record."}</p>
      <SheetView lines={c.lines.map((x) => ({ ...x, show: en || c.spokenOnly ? x.text : x.other, beside: en || c.spokenOnly ? undefined : x.text }))} lang={c.spokenOnly ? "en" : e.lang} rtl={l.rtl} />
      <section><h2>Signed by</h2><ul className="plain">{c.signed.map((x) => <li key={x.role}>{x.name}, {x.credential}, as the {x.role}, {x.at.slice(0, 10)}{x.both && ". The same person signed both."}</li>)}</ul>{c.machine && <p>The first draft came from a translation tool.</p>}{c.audio && <p>With a recording: {c.audioNote} <a href={`/api/files/${c.audio}`}>Download it</a></p>}</section>
      {c.reasons.length > 0 && <section><h2>Differences the translator explained</h2><ul className="plain">{c.reasons.map((r) => <li key={r.english}><strong>{r.english}</strong><br />{r.other}<br />{r.name}: {r.why}</li>)}</ul></section>}
      {en && !now && <p><Link href={`/app/sheets/${s.id}/edit?version=${e.no}`}>Start from these words again</Link></p>}
    </>
  );
}
