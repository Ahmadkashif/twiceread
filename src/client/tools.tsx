"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Language } from "@/engine/languages";
import { Field, Form } from "./form";
import { send } from "./send";

export function AddLanguage({ sheet, options }: { sheet: string; options: Language[] }) {
  const router = useRouter();
  return <Form button="Add this language" action={async (v) => { router.push((await send<{ url: string }>(`/api/sheets/${sheet}/languages`, { lang: v.lang })).url); }}><p data-part="field"><label htmlFor="lang">Language</label><select id="lang" name="lang" required defaultValue=""><option value="" disabled>Choose one</option><optgroup label="Compared with the English by machine, then read by people">{options.filter((l) => ["es", "pt", "zh"].includes(l.code)).map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</optgroup><optgroup label="Your own text or recording, checked by people only">{options.filter((l) => !["es", "pt", "zh"].includes(l.code)).map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</optgroup></select></p></Form>;
}
export function Flag({ path, name, on, children }: { path: string; name: string; on: boolean; children: string }) {
  const [error, setError] = useState("");
  return <><label className="check"><input type="checkbox" checked={on} onChange={async (e) => { try { await send(path, { [name]: e.target.checked }, "PATCH"); window.location.reload(); } catch (x) { setError((x as Error).message); } }} /><span>{children}</span></label><p role="alert" className="error">{error}</p></>;
}
export function BringBack({ path }: { path: string }) {
  return <Form button="Read the file in" action={async (_, f) => { const out = await send<{ taken: number; skipped: string[] }>(path, new FormData(f)); if (!out.skipped.length) { window.location.reload(); return; } return `${out.taken} ${out.taken === 1 ? "line" : "lines"} taken. Left out, because the English is not the same any more: ${out.skipped.join(" | ")} Reload the page to see the rest.`; }}><Field label="The file that came back" name="file" type="file" accept=".csv,.txt,.tsv" /></Form>;
}
export function Pull({ path }: { path: string }) {
  return <Form button="Pull it from patients now" action={async (v) => { await send(path, { why: v.why }); window.location.reload(); }}><Field label="What is wrong with it" name="why" maxLength={300} hint="The link will say that the sheet is being checked, with your phone number." /></Form>;
}
export function Phone({ phone }: { phone: string }) {
  return <Form button="Save the number" action={async (v) => { await send("/api/clinic", { phone: v.phone }, "PATCH"); window.location.reload(); }}><Field label="Phone number for patients" name="phone" type="tel" defaultValue={phone} maxLength={40} hint="It stands on every sheet, and in place of a sheet that is being checked." /></Form>;
}
export function SignerForm({ userId, name, languages, clinician, credential, all }: { userId: string; name: string; languages: string[]; clinician: boolean; credential: string; all: Language[] }) {
  return (
    <Form button={`Save for ${name}`} action={async (_, f) => { const d = new FormData(f); await send("/api/readers", { userId, languages: d.getAll("lang").map(String), clinician: d.has("clinician"), credential: String(d.get("credential") ?? "") }); return "Saved."; }}>
      <Field label="What makes them qualified" name="credential" defaultValue={credential} required={false} maxLength={120} placeholder="Certified medical interpreter, Spanish" hint="Shown under every sheet they sign. You vouch for it. We don't check it." />
      <label className="check"><input type="checkbox" name="clinician" defaultChecked={clinician} /><span>Signs as a clinician</span></label>
      <details open={languages.length > 0}><summary>Signs as a translator for</summary><div className="picks">{all.map((l) => <label key={l.code} className="check"><input type="checkbox" name="lang" value={l.code} defaultChecked={languages.includes(l.code)} /><span>{l.name}</span></label>)}</div></details>
    </Form>
  );
}
type Link = { url: string; expiresAt: string } | null;
export function MakeLink({ id, link }: { id: string; link: Link }) {
  const [say, setSay] = useState("");
  const act = async (what: string) => { setSay(""); try { await send("/api/shares", { kind: "sheet", id, do: what, days: 730 }); window.location.reload(); } catch (e) { setSay((e as Error).message); } };
  const copy = async () => { try { await navigator.clipboard.writeText(link!.url); setSay("Copied."); } catch { setSay("Select the link and copy it."); } };
  const [asking, setAsking] = useState<"renew" | "stop" | null>(null);
  return (
    <div>
      {!link ? <button type="button" onClick={() => void act("make")}>Make the link and the code</button> : asking
        ? <p className="row" role="group" aria-label="Are you sure?"><span>Codes that are already printed stop working.</span><button type="button" onClick={() => void act(asking)}>{asking === "renew" ? "Yes, make a new link" : "Yes, switch it off"}</button><button type="button" className="quiet" onClick={() => setAsking(null)}>Keep it</button></p>
        : <p className="row"><button type="button" onClick={() => void copy()}>Copy the link</button><button type="button" className="quiet" onClick={() => setAsking("renew")}>Replace it</button><button type="button" className="quiet" onClick={() => setAsking("stop")}>Switch it off</button></p>}
      <p role="status">{say}</p>
    </div>
  );
}
export const PrintButton = () => <button type="button" onClick={() => window.print()}>Print it</button>;
