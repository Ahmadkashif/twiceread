import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { Hero } from "@/client/hero";
import { EN, LANGS } from "@/client/hero-lines";
import { check } from "@/engine/check";
import { LANGUAGES } from "@/engine/languages";
import { product } from "@config";

export const metadata: Metadata = { alternates: { canonical: "/" } };
const RATES = [["Chinese", 48, 66], ["Spanish", 107, 127], ["Portuguese", 95, 108]] as const;
const AGAIN = [["Do not take more than 4 tablets in 24 hours.", "No tome más de 4 tabletas en 24 horas.", "Same to the letter: use it again"], ["Keep the bandage dry for 24 hours.", "Mantenga la venda seca durante 24 horas.", "Same to the letter: use it again"], ["Keep the bandage dry for 48 hours.", "", "Close, but 48 isn't 24: shown, never filled in"]];
export default function Home() {
  return (
    <main className="home">
      <div className="opening"><h1>Two people read it before a patient does</h1><div><p>For clinics that give out handouts in more than one language. Bring the translation you have. Twiceread compares it with your English line by line, and patients can open it only after a qualified translator and a clinician have signed.</p><Do path="/api/sample" then="/app">Open a sample clinic</Do></div></div>
      <Hero first={check(EN, LANGS.es.lost, "es")} />
      <section className="after">
        <div><h2>Change the dose, and the old sheet is gone</h2><p>A signature belongs to exact words. When someone edits the English, every language that no longer matches comes down by itself.</p><p>The code on the wall and on last year&apos;s printout stays the same. It opens the version that is approved today, or it shows your phone number. It never shows the old text.</p><p>Your list says which languages went out of date and which words changed.</p></div>
        <div className="phones"><figure><div className="phone" lang="es"><h3>Cómo tomar su antibiótico</h3><p>Tome 1 cápsula 2 veces al día durante 10 días.</p><p>Tómela con comida.</p><p>No comparta esta medicina con nadie.</p></div><figcaption>Monday, version 1</figcaption></figure><figure><div className="phone off" lang="es"><strong>Estamos revisando esta hoja.</strong><p>Por favor, llámenos: 555-0142</p></div><figcaption>Tuesday, after the English changed to 3 times a day</figcaption></figure></div>
      </section>
      <section className="again"><h2>Pay for a sentence once</h2><p>Handouts say the same things. A sentence that two people have signed goes into your clinic&apos;s own collection, and the next sheet can use it again. Only the very same English counts.</p><ol className="plain">{AGAIN.map(([e, s, w]) => <li key={e}><span>{e}</span><span lang="es">{s || "?"}</span><small>{w}</small></li>)}</ol></section>
      <section className="misses"><div><h2>The check misses things, so nobody may skip a line</h2><p>We took “do not” out of real health translations it had never seen and counted how often it noticed.</p><dl className="rate">{RATES.map(([n, got, all]) => <div key={n}><dt>{n}</dt><dd>{got} of {all} caught, {all - got} missed</dd><i aria-hidden="true"><b style={{ width: `${(100 * got) / all}%` }} /></i></div>)}</dl></div><div><p>That is better than comparing digits, which caught almost none. It is nowhere near good enough to replace a reader.</p><p>So the translator ticks every line, marked or not. Passing the check doesn&apos;t mean that a translation is right, and no page here will tell you so.</p><p><Link href="/method">How we tested it, with the misses</Link></p></div></section>
      <section className="tongues"><h2 className="unseen">Languages</h2><p className="names">{LANGUAGES.map((l) => <span key={l.code} lang={l.code === "zh" ? "zh-Hans" : l.code === "mix" ? undefined : l.code} dir={l.rtl ? "rtl" : undefined} className={["es", "pt", "zh"].includes(l.code) ? "done" : undefined}>{l.own}</span>)}</p><p>The three underlined ones are compared by machine. For the others we have no check that we could test. You bring your own text or a recording, and your people do all of the checking. For a language that is spoken more than written, a recording is enough.</p></section>
      <section className="last"><div><h2>What it doesn&apos;t do</h2><p>It doesn&apos;t translate, and it doesn&apos;t rewrite your English. It gives no medical advice, and it can&apos;t tell you that a sheet meets a law. It keeps the record of who read what, and when.</p></div><div><h2>From ${product.plans[0]!.monthly} a month</h2><p>The first {product.trialDays} days are free and need no card. Every sheet, link and recording stays yours.</p><p><Link className="button" href="/sign-up">Start with one handout</Link></p></div></section>
    </main>
  );
}
