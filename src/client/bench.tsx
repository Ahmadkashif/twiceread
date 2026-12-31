"use client";
import { useRef, useState } from "react";
import type { Language } from "@/engine/languages";
import type { Row, State } from "@/engine/state";
import { stepText, tell } from "@/engine/tell";
import { Changed, Marked } from "./marked";
import { send } from "./send";

export type Known = { exact?: { other: string; from: string }; near: { english: string; other: string; from: string }[] };
type Props = { id: string; lang: Language; first: State; known: Record<string, Known>; compared: boolean; spoken: boolean; reader: boolean; clinician: boolean; version: number | null };

/** The English and the translation, line by line. The server compares them after every change. */
export function Bench({ id, lang, first, known, compared, spoken, reader, clinician, version }: Props) {
  const [st, setSt] = useState(first), [open, setOpen] = useState(!first.live), [error, setError] = useState(""), [busy, setBusy] = useState(false), queue = useRef<Promise<unknown>>(Promise.resolve());
  const run = (path: string, body: unknown, method = "POST") => { const job = queue.current.then(async () => { setError(""); try { setSt(await send<State>(`/api/versions/${id}${path}`, body, method)); return true; } catch (e) { setError((e as Error).message); return false; } }); queue.current = job; return job; };
  const save = (lines: Record<string, string>) => run("", { lines }, "PATCH");
  const sign = async (role: "translator" | "clinician") => { setBusy(true); setError(""); try { await queue.current; await send(`/api/versions/${id}/sign`, { role, print: st.print }); window.location.reload(); } catch (e) { setError((e as Error).message); setBusy(false); } };
  const ready = st.rows.filter((r) => !r.other && known[r.id]?.exact);
  return (
    <>
      {!open && <p className="note">Patients can open this version now. A change to any word takes it away from them until two people have signed again. <button type="button" className="quiet" onClick={() => setOpen(true)}>Change the words</button></p>}
      {open && ready.length > 0 && <div className="note"><p>{ready.length} of these sentences {ready.length === 1 ? "is" : "are"} in your approved sentences, the same to the letter.</p><button type="button" onClick={() => void save(Object.fromEntries(ready.map((r) => [r.id, known[r.id]!.exact!.other])))}>Use {ready.length === 1 ? "it" : `all ${ready.length}`}</button></div>}
      <ol className="bench plain">{st.rows.map((r, i) => <Line key={r.id} n={i + 1} row={r} {...{ lang, open, reader, spoken }} known={known[r.id]} save={(t) => save({ [r.id]: t })} tick={(on) => run("/tick", { line: r.id, pair: r.pair, on })} explain={(why) => run("/reason", { line: r.id, pair: r.pair, why })} />)}</ol>
      <div className="next">
        <p><strong>{stepText(st, version)}</strong>{st.step !== "live" && !compared && !spoken && <><br /><small>The machine can&apos;t compare {lang.name}. People do all of the checking.</small></>}</p>
        <p role="alert" className="error">{error}</p>
        {st.step === "translator" && reader && <button type="button" disabled={busy} onClick={() => void sign("translator")}>Sign as the translator</button>}
        {st.step === "clinician" && clinician && <button type="button" disabled={busy} onClick={() => void sign("clinician")}>Sign as the clinician</button>}
        {["read", "translator", "settle"].includes(st.step) && !reader && <small>Someone listed as a qualified {lang.name} translator does this part.</small>}
        {st.step === "clinician" && !clinician && <small>Someone listed as a clinician does this part.</small>}
      </div>
    </>
  );
}

function Line({ n, row: r, lang, open, reader, spoken, known, save, tick, explain }: { n: number; row: Row; lang: Language; open: boolean; reader: boolean; spoken: boolean; known?: Known; save: (t: string) => Promise<boolean>; tick: (on: boolean) => Promise<boolean>; explain: (why: string) => Promise<boolean> }) {
  const [text, setText] = useState(r.other), [seen, setSeen] = useState(r.other), dirty = text.replace(/\s+/g, " ").trim() !== r.other;
  // The server's words changed (a suggestion was used, or another tidy-up): show them.
  if (r.other !== seen) { setSeen(r.other); setText(r.other); }
  const held = r.differences.length > 0 && !r.reason, code = lang.code === "zh" ? "zh-Hans" : lang.code === "mix" ? undefined : lang.code;
  return (
    <li data-kind={r.kind} data-tick={r.tick && !dirty ? "yes" : undefined} data-held={held && !dirty ? "yes" : undefined}>
      <p className="en" lang="en"><Marked text={r.text} /></p>
      {open && !spoken ? <textarea id={`t-${r.id}`} aria-label={`Line ${n} in ${lang.name}`} lang={code} dir={lang.rtl ? "rtl" : undefined} value={text} maxLength={3000} rows={Math.max(1, Math.ceil(text.length / 48))} onChange={(e) => setText(e.target.value)} onBlur={() => { if (dirty) void save(text); }} />
        : <p className="en" lang={code} dir={lang.rtl ? "rtl" : undefined}>{spoken ? "In the recording" : r.other}</p>}
      <label className="check"><input type="checkbox" checked={!!r.tick && !dirty} disabled={!reader || dirty || (!spoken && !r.other)} onChange={(e) => void tick(e.target.checked)} /><span>{spoken ? "I heard it" : "I read it"}<span className="unseen">, line {n}</span></span></label>
      {held && !dirty && <div className="held wide-cell"><p>{r.differences.map(tell).join(" ")}</p>{reader ? <Explain n={n} explain={explain} /> : <p>Fix the line, or let the translator explain it.</p>}</div>}
      {r.reason && !dirty && <p className="note wide-cell">{r.differences.length ? r.differences.map(tell).join(" ") : ""} {r.reason.name} wrote: {r.reason.why} {reader && open && <button type="button" className="quiet" onClick={() => void explain("")}>Take this back</button>}</p>}
      {open && !r.other && !dirty && !known?.exact && known?.near.map((k) => <div key={k.english} className="known wide-cell"><p><small>Close to one you approved in {k.from}, but not the same. The words that differ are marked.</small></p><p lang="en"><Changed was={r.text} now={k.english} /></p><p lang={code}>{k.other}</p><button type="button" className="quiet" onClick={() => { setText(k.other); document.getElementById(`t-${r.id}`)?.focus(); }}>Copy it and change it</button></div>)}
    </li>
  );
}
function Explain({ n, explain }: { n: number; explain: (why: string) => Promise<boolean> }) {
  const [on, setOn] = useState(false), [why, setWhy] = useState("");
  if (!on) return <button type="button" className="quiet" onClick={() => setOn(true)}>It&apos;s right, and I&apos;ll say why</button>;
  return <div><label htmlFor={`why${n}`}>Why is line {n} right? The clinician reads this before signing.</label><textarea id={`why${n}`} value={why} maxLength={500} onChange={(e) => setWhy(e.target.value)} /><p className="row"><button type="button" className="quiet" onClick={() => void explain(why)}>Save the reason</button><button type="button" className="quiet" onClick={() => setOn(false)}>Cancel</button></p></div>;
}
