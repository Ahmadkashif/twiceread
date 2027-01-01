import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { EnglishSign } from "@/client/english-sign";
import { Marked } from "@/client/marked";
import { Qr } from "@/client/qr";
import { Stamps } from "@/client/stamps";
import { AddLanguage, MakeLink, Phone, Pull } from "@/client/tools";
import { LANGUAGES, language } from "@/engine/languages";
import { stepText } from "@/engine/tell";
import { clinicOf, editionsOf, getSheet, readerOf, versionsOf, viewOf } from "@/product/desk";
import { Oops } from "@/server/errors";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";
import { dayOf } from "@/server/zone";

export const metadata: Metadata = { title: "Sheet" };
export default async function Page({ params }: PageProps<"/app/sheets/[id]">) {
  const ws = await pageWorkspace(), { id } = await params;
  let s; try { s = getSheet(ws, id); } catch (e) { if (e instanceof Oops) notFound(); throw e; }
  const all = versionsOf(ws, id).map((v) => ({ v, st: viewOf(ws, v, s), past: editionsOf(ws, v.id) })), en = all[0]!, clinic = clinicOf(ws), me = readerOf(ws, ws.userId), link = getShare(ws, "sheet", id), ever = all.some((x) => x.past.length);
  return (
    <>
      <p className="back"><Link href="/app">All sheets</Link></p>
      <div className="head-row"><h1>{s.title}</h1>{!s.archived_at && <Link className="button quiet" href={`/app/sheets/${id}/edit`}>Change the English</Link>}</div>
      {s.archived_at && <p className="note">This sheet is out of use. Its link tells patients to call you. <Do path={`/api/sheets/${id}`} method="PATCH" body={{ archived: false }}>Bring it back</Do></p>}
      <section aria-labelledby="langs"><h2 id="langs">Languages</h2>
        <ul className="langs plain">{all.map(({ v, st, past }) => <li key={v.id} data-step={st.step}><Link href={v.lang === "en" ? "#english" : `/app/sheets/${id}/${v.lang}`}><strong>{language(v.lang).name}</strong><span>{stepText(st, past[0]?.no)}</span></Link></li>)}</ul>
      </section>
      {!s.archived_at && <section><AddLanguage sheet={id} options={LANGUAGES.filter((l) => !all.some((x) => x.v.lang === l.code))} /></section>}
      <section aria-labelledby="give"><h2 id="give">Give it to patients</h2>
        {!clinic.phone ? ws.role === "owner" ? <Phone phone="" /> : <p>An owner has to add the clinic&apos;s phone number under People first.</p>
          : !ever ? <p>Once a language is approved you get a link, a code to scan and a page to print.</p>
            : <div className="links"><div className="qr">{link && <Qr url={link.url} label="Code that opens this sheet" />}</div><div>
              {link && <p><a href={link.url}><code>{link.url}</code></a><br /><small>Works until {dayOf(ws, link.expiresAt)}. Every approval adds two years from that day.</small></p>}
              <p>One link for every language. It opens the approved version and nothing else. While a language is being checked, it shows {clinic.phone} instead.</p>
              <MakeLink id={id} link={link} />
              <h3>Print</h3><p className="row">{all.filter((x) => x.st.live && !s.archived_at).map(({ v }) => <Link key={v.id} href={`/app/sheets/${id}/print?l=${v.lang}`}>{language(v.lang).name}</Link>)}{!all.some((x) => x.st.live) && "Nothing is approved now."}</p>
            </div></div>}
      </section>
      <section id="english" aria-labelledby="en"><h2 id="en">The English</h2>
        <Stamps english translator={null} clinician={en.st.clinician} />
        <EnglishSign id={en.v.id} print={en.st.print} live={en.st.live} clinician={!!me?.clinician && !s.archived_at} />
        <ol className="bench plain">{en.st.rows.map((r) => <li key={r.id} data-kind={r.kind} className="wide-only"><p className="en wide-cell"><Marked text={r.text} /></p></li>)}</ol>
        <p className="small">Bold underline marks a “do not” or a limit. A thin line marks an amount. The marks can miss something, so every line counts.</p>
        {en.past.length > 0 && <p>Earlier versions: {en.past.map((e, i) => <span key={e.id}>{i > 0 && ", "}<Link href={`/app/versions/${e.id}`}>version {e.no}</Link></span>)}</p>}
        {en.st.live && !s.archived_at && <details><summary>Something is wrong with it</summary><Pull path={`/api/versions/${en.v.id}/pull`} /></details>}
      </section>
      {!s.archived_at && <section aria-labelledby="stop"><h2 id="stop">Stop using it</h2>{ever ? <Do path={`/api/sheets/${id}`} method="PATCH" body={{ archived: true }} confirm="Patients will see your phone number instead. You can bring it back.">Take it out of use</Do> : <Do path={`/api/sheets/${id}`} method="DELETE" confirm="It was never approved, so nothing is kept." then="/app">Delete this sheet</Do>}</section>}
    </>
  );
}
