"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { hints } from "@/engine/plain";
import { parse } from "@/engine/sheet";
import { Form } from "./form";
import { send } from "./send";

const EXAMPLE = "Caring for a burn\n\nAt home\n- Keep the bandage dry for 24 hours.\n- Do not put ice on the burn.\n\nCall us if you have a fever.";
/** The English of a sheet. The list beside it points at long sentences and hard words. It changes nothing by itself. */
export function WriteSheet({ id, text: first = "", was }: { id?: string; text?: string; was?: string }) {
  const [text, setText] = useState(first), [say, setSay] = useState(""), router = useRouter();
  const lines = useMemo(() => parse(text), [text]), found = useMemo(() => lines.flatMap((l) => hints(l.text).map((h) => ({ ...h, text: l.text }))), [lines]);
  const bring = async (f: File | undefined) => {
    if (!f) return; const form = new FormData(); form.set("file", f); setSay("Reading the file.");
    try { setText((await send<{ text: string }>("/api/import", form)).text); setSay(`${f.name} is in the box. Check it, because pictures and tables stay behind.`); } catch (e) { setSay((e as Error).message); }
  };
  return (
    <div className="write">
      <Form button={id ? "Save the English" : "Save this sheet"} action={async () => {
        if (id) { await send(`/api/sheets/${id}`, { text, was }, "PATCH"); router.push(`/app/sheets/${id}`); router.refresh(); }
        else router.push(`/app/sheets/${(await send<{ id: string }>("/api/sheets", { text })).id}`);
      }}>
        <p data-part="field"><label htmlFor="docx">Bring in a Word or text file</label><input id="docx" type="file" accept=".docx,.txt" onChange={(e) => void bring(e.target.files?.[0])} /></p>
        <p role="status" data-part="note">{say}</p>
        <p data-part="field"><label htmlFor="text">Or type or paste it here</label><textarea id="text" value={text} onChange={(e) => setText(e.target.value)} placeholder={EXAMPLE} maxLength={60000} required spellCheck aria-describedby="text-who" /><small>The first line is the title. Start a bullet with a dash. A short line without a period becomes a heading.</small><small id="text-who">Anyone with the link can read this. Leave out names and anything about one patient.</small></p>
      </Form>
      <section aria-labelledby="easier"><h2 id="easier">Easier to read</h2>
        {lines.length < 2 ? <p>Long sentences and hard words show up here while you type.</p> : <p>{lines.length} {lines.length === 1 ? "line" : "lines"} to translate. {found.length ? `${found.length} ${found.length === 1 ? "place" : "places"} could be plainer.` : "No long sentences and no words from our list of hard ones."}</p>}
        <ul className="plain hints">{found.slice(0, 12).map((h, i) => <li key={i}><strong>{h.what}</strong> {h.try}<br /><small>{h.text}</small></li>)}</ul>
        {found.length > 12 && <p>And {found.length - 12} more.</p>}
        <p className="small">You decide. Nothing here changes your words, and an easy word can still be the wrong one.</p>
      </section>
    </div>
  );
}
