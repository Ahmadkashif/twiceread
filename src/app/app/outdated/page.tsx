import type { Metadata } from "next";
import Link from "next/link";
import { Changed } from "@/client/marked";
import { language } from "@/engine/languages";
import { stepText } from "@/engine/tell";
import { editionsOf, overview, type Printed, sinceApproved } from "@/product/desk";
import type { Signature } from "@/engine/state";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Out of date" };
const LABEL = { english: "English changed", other: "Translation changed", new: "New line", gone: "Line taken out" };
export default async function Page() {
  const ws = await pageWorkspace(), list = overview(ws).flatMap(({ sheet, versions }) => versions.filter((x) => x.last && !x.st.live).map((x) => ({ sheet, ...x, last: x.last! })));
  return (
    <>
      <h1>Out of date</h1>
      <p>Languages that patients could read before and can&apos;t now. The link shows your phone number until each one is signed again.</p>
      {list.length === 0 && <p>Nothing is out of date. When someone changes an approved sheet, its languages are listed here with the exact words that changed.</p>}
      {list.map(({ sheet, v, st, last }) => {
        const all = sinceApproved(st, last), pulled = ws.data.list<Signature>("signature", { where: { version_id: v.id, print: last.print }, desc: true }).find((x) => x.withdrawn_at), was = JSON.parse(last.content) as Printed;
        return <section key={v.id} aria-labelledby={v.id}><h2 id={v.id}><Link href={v.lang === "en" ? `/app/sheets/${sheet.id}` : `/app/sheets/${sheet.id}/${v.lang}`}>{sheet.title}, {language(v.lang).name}</Link></h2>
          <p>{stepText(st, last.no)}. Version {last.no} was approved {last.created_at.slice(0, 10)}. {editionsOf(ws, v.id).length > 1 ? "" : "It was the first."}</p>
          {pulled && <p className="note">{pulled.withdrawn_by} pulled it on {pulled.withdrawn_at!.slice(0, 10)}: {pulled.withdrawn_why}</p>}
          <ul className="diffs plain">{all.map((d, i) => <li key={i}><strong>{LABEL[d.what]}</strong><p>{d.before && <><span className="unseen">Before: </span>{d.before}</>}</p><p>{d.after && <><span className="unseen">Now: </span><Changed was={d.before} now={d.after} /></>}</p></li>)}</ul>
          {!all.length && !pulled && <p>{was.audio !== v.audio ? "The recording changed. The words are the same." : "The words are the same, but how the translation is marked has changed."}</p>}
        </section>;
      })}
    </>
  );
}
