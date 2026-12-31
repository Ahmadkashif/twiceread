import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { Bench, type Known } from "@/client/bench";
import { Recorder } from "@/client/recorder";
import { Stamps } from "@/client/stamps";
import { BringBack, Flag, Pull } from "@/client/tools";
import { checked, language } from "@/engine/languages";
import { exact, near } from "@/engine/sheet";
import { editionsOf, getSheet, phrasesOf, readerOf, reads, versionsOf, viewFor } from "@/product/desk";
import { Oops } from "@/server/errors";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Translation" };
export default async function Page({ params }: PageProps<"/app/sheets/[id]/[lang]">) {
  const ws = await pageWorkspace(), { id, lang } = await params;
  let s; try { s = getSheet(ws, id); } catch (e) { if (e instanceof Oops) notFound(); throw e; }
  const v = versionsOf(ws, id).find((x) => x.lang === lang); if (!v || lang === "en") notFound();
  const st = viewFor(ws, v, s), l = language(lang), me = readerOf(ws, ws.userId), past = editionsOf(ws, v.id), bank = phrasesOf(ws, lang), path = `/api/versions/${v.id}`, compared = checked(lang);
  const known: Record<string, Known> = {};
  for (const r of st.rows) if (!r.other) { const e = exact(r.text, bank); known[r.id] = { exact: e && { other: e.other, from: e.sheet_title }, near: e ? [] : near(r.text, bank, 1).map((n) => ({ english: n.english, other: n.other, from: n.sheet_title })) }; }
  return (
    <>
      <p className="back"><Link href={`/app/sheets/${id}`}>{s.title}</Link></p>
      <h1>{l.name}</h1>
      {compared ? <p>Numbers, units, times, every “do not” and “stop” are compared with the English. The comparison misses things, so a person ticks every line. <Link href="/method">What it misses</Link></p>
        : <p>We have no check for {l.name} that we could test, so nothing here is compared by machine. Bring your own text or recording, and let a qualified person read every line.</p>}
      {s.archived_at && <p className="note">This sheet is out of use. Bring it back before you sign anything.</p>}
      <Stamps translator={st.translator} clinician={st.clinician} />
      <Bench key={st.print + st.live} id={v.id} lang={l} first={st} known={known} compared={compared} spoken={!!v.spoken_only} reader={reads(me, lang)} clinician={!!me?.clinician} version={past[0]?.no ?? null} />
      <div className="beneath">
      <section aria-labelledby="rec"><h2 id="rec">Recording</h2>
        {v.audio ? <><audio controls preload="none" src={`${path}/audio?v=${v.audio.slice(0, 8)}`} /><p>{v.audio_note}{st.staleAudio && <strong> The words changed after this was made. Record it again or remove it.</strong>}</p></> : <p>For patients who would rather listen, or who don&apos;t read. Both signatures cover it.</p>}
        <details open={!v.audio && !!v.spoken_only}><summary>{v.audio ? "Replace or remove it" : "Add a recording"}</summary>{st.live && <p className="note">A new recording takes this version away from patients until two people have signed again.</p>}<Recorder path={`${path}/audio`} me={ws.sample ? "Sample visitor" : ws.userName} has={!!v.audio} />{v.audio && <Do path={`${path}/audio`} method="DELETE" confirm="Remove the recording?">Remove it</Do>}</details>
      </section>
      <section aria-labelledby="out"><h2 id="out">Someone outside translates it</h2>
        <p>Send them this file. They write in the third column and send it back. Lines whose English changed in the meantime are left out and named.</p>
        <p><a href={`${path}/csv`} download>Download the file for a translator (CSV)</a></p>
        {v.spoken_only ? null : <BringBack path={`${path}/csv`} />}
      </section>
      <section aria-labelledby="about"><h2 id="about">About this translation</h2>
        <Flag path={path} name="machine" on={!!v.machine}>The first draft came from a translation tool. Both signers and the record show it.</Flag>
        <Flag path={path} name="spokenOnly" on={!!v.spoken_only}>There is only a recording, because the language is spoken more than written.</Flag>
        {past.length > 0 && <p>Earlier versions: {past.map((e, i) => <span key={e.id}>{i > 0 && ", "}<Link href={`/app/versions/${e.id}`}>version {e.no}</Link></span>)}</p>}
        {st.live && <details><summary>Something is wrong with it</summary><Pull path={`${path}/pull`} /></details>}
        {!past.length && <Do path={path} method="DELETE" confirm={`Remove the ${l.name}? It was never approved, so nothing is kept.`} then={`/app/sheets/${id}`}>Remove this language</Do>}
      </section>
      </div>
    </>
  );
}
