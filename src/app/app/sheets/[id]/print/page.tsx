import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Qr } from "@/client/qr";
import { SheetView } from "@/client/sheet-view";
import { PrintButton } from "@/client/tools";
import { language } from "@/engine/languages";
import { clinicOf, forPatients, getSheet } from "@/product/desk";
import { Oops } from "@/server/errors";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";

export const metadata: Metadata = { title: "Print" };
export default async function Page({ params, searchParams }: PageProps<"/app/sheets/[id]/print">) {
  const ws = await pageWorkspace(), { id } = await params, { l = "en", en } = await searchParams;
  let s; try { s = getSheet(ws, id); } catch (e) { if (e instanceof Oops) notFound(); throw e; }
  const e = forPatients(ws, s).find((p) => p.lang === l)?.edition, lang = language(String(l)), link = getShare(ws, "sheet", id), both = en === "1" && l !== "en";
  if (!e) return <><p className="back"><Link href={`/app/sheets/${id}`}>{s.title}</Link></p><h1>Nothing to print</h1><p>The {lang.name} isn&apos;t approved now, so it can&apos;t be printed.</p></>;
  return (
    <>
      <div className="noprint"><p className="back"><Link href={`/app/sheets/${id}`}>{s.title}</Link></p><p className="row"><PrintButton />{l !== "en" && <Link href={`/app/sheets/${id}/print?l=${l}${both ? "" : "&en=1"}`}>{both ? `Only the ${lang.name}` : "With the English under each line"}</Link>}</p>{!link && <p>Make the link on the sheet&apos;s page first if you want the code on the paper.</p>}</div>
      {ws.sample && <p><strong>Sample. Made up, and not for patients.</strong></p>}
      <SheetView lines={e.content.lines.map((x) => ({ ...x, show: l === "en" || e.content.spokenOnly ? x.text : x.other, beside: both && !e.content.spokenOnly ? x.text : undefined }))} lang={e.content.spokenOnly ? "en" : String(l)} rtl={lang.rtl} />
      <footer className="print-foot">{link ? <Qr url={`${link.url}?l=${l}`} label="Code that opens this sheet" /> : <span />}<p><strong>{ws.name}, {clinicOf(ws).phone}</strong><br />{lang.own}, version {e.no}, approved {e.at.slice(0, 10)} by {e.content.signed.map((x) => x.name).join(" and ")}.{link && <><br />Paper gets old. The code always opens the version that is approved today.</>}</p></footer>
    </>
  );
}
