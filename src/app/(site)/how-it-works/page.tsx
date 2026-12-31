import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "How it works", description: "From an English handout to a link patients can open: compare, tick, sign twice, print.", alternates: { canonical: "/how-it-works" } };
export default function Page() {
  return (
    <main className="page"><h1>From your handout to the patient&apos;s phone</h1><p>You need one English handout and a person who reads the other language well enough to answer for it.</p>
      <ol className="steps">
        <li><div><h2>Put in the English</h2><p>Paste it, or bring a Word file. Each sentence gets its own line. Long sentences and hard words are pointed out, and you decide what to do with them. A clinician signs the English first.</p></div><figure><p><span className="m-not">Do not</span> put ice on the burn.</p><p>Discontinue the ointment if you itch.</p><figcaption>“Discontinue” is on our list of hard words. Try “stop”.</figcaption></figure></li>
        <li><div><h2>Put the translation beside it</h2><p>Type it, paste it, or send a file to your usual translator and read it back in. Sentences your clinic has approved before are ready to use again.</p><p>If the first draft came from a translation tool, you mark that. Both signers see it.</p></div><figure><p>Keep the bandage dry for 24 hours.</p><p lang="es">Mantenga la venda seca durante 24 horas.</p><figcaption>From “Caring for your stitches”, signed by two people</figcaption></figure></li>
        <li><div><h2>Settle what differs</h2><p>In Spanish, Portuguese and Chinese, the page compares doses, units, times, dates, numbers, every “do not” and “stop”. A line that differs is held. The translator fixes it, or writes why it is right, and the clinician reads that reason.</p></div><figure><p>Take 1 capsule 3 times a day for 7 days.</p><p lang="es">Tome 1 cápsula 2 veces al día durante 7 días.</p><div className="held"><p>The English says “3 times”. This line says “2 veces”.</p></div></figure></li>
        <li><div><h2>Read, tick and sign</h2><p>The translator ticks every line, in every language. Then two people sign: the translator for the words, the clinician for the sheet. An owner decides who is qualified, and says why. In a small clinic one person may do both if the owner allows it, and the record says so.</p></div><figure><p><strong>Translator</strong> signs that each line says what the English says.</p><p><strong>Clinician</strong> signs that this version may go to patients.</p></figure></li>
        <li><div><h2>Give it out</h2><p>One link and one code for all languages, and a page to print with its version and date. Add a recording for people who would rather listen. The patient needs no app and no account.</p></div><figure><p>A change to a word, a recording or a reason ends both signatures at once. So does the button “Pull it from patients now”, which anyone in the clinic can press.</p></figure></li>
      </ol>
      <p><Link className="button" href="/sign-up">Start with one handout</Link></p>
    </main>
  );
}
