import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Help", alternates: { canonical: "/help" } };
const Q: [string, string][] = [
  ["Where do I start?", "Invite your translator and your clinician under Workspace. Then say under People who signs for what, and add your phone number. After that, bring in one handout."],
  ["Who counts as qualified?", "Your clinic decides and writes down why. We show that reason under every sheet the person signs. We don't check certificates."],
  ["I'm the only bilingual clinician. Can I sign both?", "Yes, if an owner switches it on under People. Every version you sign that way says that one person signed both."],
  ["A line is held, but it's right.", "The translator chooses “It's right, and I'll say why” and writes a sentence. The clinician sees it before signing, and it stays in the record. If the line changes later, the reason no longer counts."],
  ["Why are my ticks gone?", "A tick belongs to one pair of sentences. When the English or the translation of that line changes, only that line has to be read again. Another translator's ticks don't count for your signature."],
  ["Can I use a translation tool for the first draft?", "That is your decision, outside Twiceread. Mark it on the page if you do. Both signers then know, and a qualified person still reads every line. Ask your lawyer which rules apply to you."],
  ["We only have a paper in Mixteco, or no text at all.", "Add the language, choose “There is only a recording”, and record someone reading it. The translator listens and ticks each line they heard."],
  ["Something is wrong with a sheet patients can see.", "Open the language and choose “Something is wrong with it”. Everyone in the clinic can do this, also after a trial has ended. The link shows your phone number at once. Printed paper has to be collected by hand."],
  ["Does the code on a poster stop working?", "It works for two years, and every approval adds two years from that day. If you replace or switch off the link, printed codes stop."],
  ["Can we text the link to patients?", "Copy the link and send it with the tool you already use. Twiceread sends no texts and knows no patients."],
];
export default function Page() {
  return <main className="page narrow faq"><h1>Help</h1><div>{Q.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}<p style={{ marginTop: "1.6rem" }}>Not here? <Link href="/contact">Write to us</Link>.</p></div></main>;
}
