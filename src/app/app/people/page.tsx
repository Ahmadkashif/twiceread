import type { Metadata } from "next";
import Link from "next/link";
import { Flag, Phone, SignerForm } from "@/client/tools";
import { LANGUAGES, language } from "@/engine/languages";
import { clinicOf, readersOf } from "@/product/desk";
import { db } from "@/server/db";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "People" };
export default async function Page() {
  const ws = await pageWorkspace(), owner = ws.role === "owner", clinic = clinicOf(ws), readers = readersOf(ws);
  const people = db().prepare("select u.id, u.name from member m join user u on u.id = m.userId where m.organizationId = ? order by m.createdAt").all(ws.id) as { id: string; name: string }[], made = readers.filter((r) => ws.sample && !people.some((p) => p.id === r.user_id));
  const does = (r?: (typeof readers)[number]) => { if (!r) return "Can write and edit, but doesn't sign."; const langs = JSON.parse(r.languages) as string[], what = [r.clinician && "a clinician", langs.length && `a translator for ${langs.map((c) => language(c).name).join(", ")}`].filter(Boolean); return what.length ? `Signs as ${what.join(" and ")}. ${r.credential}.` : "Can write and edit, but doesn't sign."; };
  return (
    <>
      <h1>People</h1>
      <p>Anyone in your clinic can write. Only the people you name here can sign. {owner && !ws.sample && <>Invite them under <Link href="/app/settings#people">Workspace</Link> first.</>}</p>
      <section aria-labelledby="who"><h2 id="who">Who signs</h2>
        {people.map((p) => { const r = readers.find((x) => x.user_id === p.id), name = ws.sample ? "Sample visitor" : p.name; return <div key={p.id} className="person"><h3>{name}{p.id === ws.userId && " (you)"}</h3><p>{does(r)}</p>{owner && <details><summary>Change</summary><SignerForm userId={p.id} name={name} languages={r ? JSON.parse(r.languages) : []} clinician={!!r?.clinician} credential={r?.credential ?? ""} all={LANGUAGES} /></details>}</div>; })}
        {made.map((r) => <div key={r.id} className="person"><h3>{r.name}</h3><p>{does(r)}</p></div>)}
      </section>
      <section aria-labelledby="same"><h2 id="same">One person, two signatures</h2>
        <p>In a small clinic the only bilingual clinician may be qualified for both. When this is on, one person can sign both, and every version they sign says so.</p>
        {owner ? <Flag path="/api/clinic" name="samePerson" on={!!clinic.same_person}>Let one person sign as the translator and as the clinician</Flag> : <p>{clinic.same_person ? "This is on." : "This is off. Two people must sign."}</p>}
      </section>
      <section aria-labelledby="tel"><h2 id="tel">Phone number</h2>{owner ? <Phone phone={clinic.phone} /> : <p>{clinic.phone || "Not set yet. An owner can add it."}</p>}</section>
    </>
  );
}
