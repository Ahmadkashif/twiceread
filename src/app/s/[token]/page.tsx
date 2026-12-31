import type { Metadata } from "next";
import { SheetView } from "@/client/sheet-view";
import { language } from "@/engine/languages";
import { clinicOf, forPatients, type SheetRow } from "@/product/desk";
import { db } from "@/server/db";
import { pageShare } from "@/server/page";
import { scoped } from "@/server/scoped";

export const metadata: Metadata = { title: "Your sheet", robots: "noindex" };
/** The only words we wrote in other languages for patients. Every other language shows the English and the number. */
const SAY: Record<string, { checking: string; call: string; listen: string; english: string; choose: string }> = {
  en: { checking: "This sheet is being checked.", call: "Please call us:", listen: "Listen to this sheet", english: "Show the English", choose: "Choose your language" },
  es: { checking: "Estamos revisando esta hoja.", call: "Por favor, llámenos:", listen: "Escuchar esta hoja", english: "Mostrar el inglés", choose: "Elija su idioma" },
  pt: { checking: "Estamos revisando esta folha.", call: "Por favor, ligue para nós:", listen: "Ouvir esta folha", english: "Mostrar o inglês", choose: "Escolha seu idioma" },
  zh: { checking: "我们正在核对这份说明。", call: "请给我们打电话：", listen: "收听这份说明", english: "显示英文", choose: "请选择语言" },
};
export default async function Page({ params, searchParams }: PageProps<"/s/[token]">) {
  const { token } = await params, { l, en } = await searchParams, { row, workspaceId, workspaceName } = await pageShare<SheetRow>("sheet", token), d = { id: workspaceId, data: scoped(workspaceId) };
  const all = forPatients(d, row), phone = clinicOf(d).phone, sample = !!(db().prepare("select sample from workspace where id = ?").get(workspaceId) as { sample: number }).sample, now = all.find((p) => p.lang === l), lang = now && language(now.lang), t = SAY[now?.lang ?? "en"] ?? SAY.en!, code = lang?.code === "zh" ? "zh-Hans" : lang?.code, e = now?.edition, own = SAY[now?.lang ?? "en"] ? code : "en";
  const call = <p><a className="button" href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a></p>, both = en === "1" && now?.lang !== "en";
  return (
    <main className="patient">
      <header><p>{workspaceName}</p><p><a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a></p></header>
      {sample && <p className="note"><strong>Sample.</strong> This sheet is made up. Please don&apos;t follow it.</p>}
      {!now && <h1>{["en", "es", "pt", "zh"].filter((c) => all.some((p) => p.lang === c)).map((c) => <span key={c} lang={c === "zh" ? "zh-Hans" : c} style={{ display: "block" }}>{SAY[c]!.choose}</span>)}</h1>}
      <nav className="pick noprint" aria-label="Languages">{all.map((p) => { const x = language(p.lang); return <a key={p.lang} href={`/s/${token}?l=${p.lang}`} lang={x.code === "zh" ? "zh-Hans" : x.code === "mix" ? undefined : x.code} aria-current={p === now ? "page" : undefined}>{x.own}</a>; })}</nav>
      {now && !e && <section className="checking" lang={own}><h1>{t.checking}</h1><p>{t.call}</p>{call}</section>}
      {now && e && <>
        {e.content.audio && <div className="listen noprint"><p lang={own}><strong>{t.listen}</strong></p><audio controls preload="none" src={`/api/shared/${token}?l=${now.lang}&v=${e.no}`} /><p>{e.content.audioNote}</p></div>}
        {e.content.spokenOnly && <p>This sheet is spoken. Here is the English.</p>}
        <SheetView lines={e.content.lines.map((x) => ({ ...x, show: now.lang === "en" || e.content.spokenOnly ? x.text : x.other, beside: both && !e.content.spokenOnly ? x.text : undefined }))} lang={e.content.spokenOnly ? "en" : now.lang} rtl={lang!.rtl} />
        {now.lang !== "en" && !e.content.spokenOnly && !both && <p className="noprint" lang={own}><a href={`/s/${token}?l=${now.lang}&en=1`}>{t.english}</a></p>}
        <footer className="signed"><p>Version {e.no}, approved {e.at.slice(0, 10)}. {e.content.signed.map((x) => `${x.name} (${x.credential}) signed as the ${x.role}`).join(". ")}.{e.content.signed.some((x) => x.both) && " One person signed both."}</p></footer>
      </>}
      {!all.length && <section className="checking"><h1>{SAY.en!.checking}</h1><p>{SAY.en!.call}</p>{call}</section>}
    </main>
  );
}
