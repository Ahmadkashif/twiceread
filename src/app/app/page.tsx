import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { language } from "@/engine/languages";
import { stepText } from "@/engine/tell";
import { clinicOf, type Entry, overview, readerOf, readersOf, reads } from "@/product/desk";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Sheets" };

export default async function Page() {
  const ws = await pageWorkspace(), all = overview(ws), old = overview(ws, { archived: true }), me = readerOf(ws, ws.userId), clinic = clinicOf(ws), signers = readersOf(ws);
  const mine = all.flatMap(({ sheet, versions }) => versions.flatMap(({ v, st }) => {
    const name = language(v.lang).name, open = versions.some((x) => x.v.lang === "en" && x.st.live);
    const what = st.step === "clinician" ? me?.clinician && (v.lang === "en" || open) && (st.translator?.user_id !== ws.userId || clinic.same_person) ? `Read the ${name} and sign as the clinician` : null
      : st.step !== "live" && v.lang !== "en" && reads(me, v.lang) ? { write: `Write the ${name}`, settle: `Fix or explain the ${name}: ${stepText(st).replace("Held: ", "")}`, record: `Record the ${name}`, read: `Read the ${name}, line by line`, translator: `Sign the ${name} as the translator` }[st.step] : null;
    return what ? [{ key: v.id, href: v.lang === "en" ? `/app/sheets/${sheet.id}` : `/app/sheets/${sheet.id}/${v.lang}`, title: sheet.title, what }] : [];
  }));
  const setup = [!clinic.phone && "the phone number patients should call", !signers.some((r) => r.clinician) && "who signs as a clinician", !signers.some((r) => r.languages !== "[]") && "who signs as a translator"].filter(Boolean);
  return (
    <>
      <div className="head-row"><h1>Sheets</h1><Link className="button" href="/app/new">New sheet</Link></div>
      {all.length === 0 && <section><p>No sheets yet. Bring in one handout you give out every day, in English. Then add a language and paste the translation you already have.</p></section>}
      {!ws.sample && setup.length > 0 && <p className="note">Before the first signature we need to know {setup.join(", and ")}. <Link href="/app/people">Fill it in under People</Link></p>}
      {mine.length > 0 && <section className="todo" aria-labelledby="mine"><h2 id="mine">Waiting for you</h2><ul className="plain">{mine.map((m) => <li key={m.key}><Link href={m.href}><strong>{m.what}</strong><span>{m.title}</span></Link></li>)}</ul></section>}
      {all.length > 0 && <ul className="sheets plain">{all.map((e) => <Row key={e.sheet.id} e={e} />)}</ul>}
      {old.length > 0 && <details><summary>Out of use ({old.length})</summary><ul className="sheets plain">{old.map(({ sheet }) => <li key={sheet.id}><h2><Link href={`/app/sheets/${sheet.id}`}>{sheet.title}</Link></h2><Do path={`/api/sheets/${sheet.id}`} method="PATCH" body={{ archived: false }}>Bring it back</Do></li>)}</ul></details>}
    </>
  );
}
function Row({ e: { sheet, versions } }: { e: Entry }) {
  return <li><h2><Link href={`/app/sheets/${sheet.id}`}>{sheet.title}</Link></h2><ul className="langs plain">{versions.map(({ v, st, last }) => <li key={v.id} data-step={st.step}><Link href={v.lang === "en" ? `/app/sheets/${sheet.id}` : `/app/sheets/${sheet.id}/${v.lang}`}><strong>{language(v.lang).name}</strong><span>{stepText(st, last?.no)}</span></Link></li>)}</ul></li>;
}
