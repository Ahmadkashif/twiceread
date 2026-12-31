"use client";
import { useState } from "react";
import { check, type Difference } from "@/engine/check";
import { tell } from "@/engine/tell";
import { EN, LANGS } from "./hero-lines";

type Lang = keyof typeof LANGS;
/** `first` is the answer for the opening line, worked out on the server so that the page starts quickly.
    The trade in one line: the English, a translation you can change, the check, and the two signatures that a change wipes out. */
export function Hero({ first }: { first: Difference[] }) {
  const [lang, setLang] = useState<Lang>("es"), [text, setText] = useState<string>(LANGS.es.lost), [signed, setSigned] = useState(0), l = LANGS[lang];
  const put = (t: string) => { setText(t); setSigned(0); }, found = lang === "es" && text === LANGS.es.lost ? first : check(EN, text, lang), ok = found.length === 0;
  return (
    <section className="hero-sheets" aria-label="Try the check on one line">
      <div className="print-one"><p className="who">English</p><p className="big" lang="en">{EN}</p><p className="hint">{lang === "es" ? "The Spanish starts without its “no”." : `The ${l.name} starts without its “not”.`} Put it back, change the 4, or type your own words.</p></div>
      <div className="print-both" role="status">
        {!ok ? <><p className="verdict">Held</p><p>{found.map(tell).join(" ")}</p><p className="small">Nobody can sign it like this.</p></>
          : signed === 0 ? <><p className="verdict">Nothing differs</p><p>That doesn&apos;t make it right. A qualified translator has to read it.</p><button type="button" onClick={() => setSigned(1)}>Sign as the translator</button></>
            : signed === 1 ? <><p className="verdict">Signed once</p><p>Patients still can&apos;t open it. The clinician signs next.</p><button type="button" onClick={() => setSigned(2)}>Sign as the clinician</button></>
              : <><p className="verdict">Signed twice</p><p>Patients can open exactly these words. Change one, and both signatures are gone.</p></>}
      </div>
      <div className="print-two"><p className="who row">{(Object.keys(LANGS) as Lang[]).map((k) => <button key={k} type="button" className="lang" aria-pressed={k === lang} onClick={() => { setLang(k); put(LANGS[k].lost); }}>{LANGS[k].name}</button>)}</p>
        <label htmlFor="try" className="unseen">The {l.name} line. Change it.</label><textarea id="try" className="big" lang={l.code} rows={2} value={text} maxLength={200} onChange={(e) => put(e.target.value)} />
        <p className="row tries"><button type="button" className="quiet" onClick={() => put(l.right)}>Put it right</button><button type="button" className="quiet" onClick={() => put(l.lost)}>Lose the “do not”</button><button type="button" className="quiet" onClick={() => put(l.number)}>Change 4 to 6</button></p></div>
    </section>
  );
}
