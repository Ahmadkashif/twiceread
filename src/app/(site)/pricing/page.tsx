import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
export const metadata: Metadata = { title: "Pricing", description: `From $${product.plans[0]!.monthly} a month for one clinic. Every language included.`, alternates: { canonical: "/pricing" } };
const says: Record<string, string> = { clinic: "One clinic with a shelf of everyday handouts.", center: "A health center with several sites and one set of sheets." };
export default function Page() {
  return (
    <main className="page"><h1>By the clinic, and never by the word</h1><p>Your translator still gets paid for new sentences. You stop paying for the ones you already have.</p>
      <ul className="prices">{product.plans.map((p) => <li key={p.id}><h2>{p.name}</h2><p><strong>${p.monthly}</strong> a month</p><p>{says[p.id]}</p><p>{p.limits.sheets} sheets in use, each in as many languages as you need. {p.limits.members} people. {(p.limits.storageMb / 1000).toLocaleString("en-US")} GB for recordings and files.</p></li>)}</ul>
      <p><Link className="button" href="/sign-up">Start free for {product.trialDays} days</Link></p>
      <div className="two"><section><h2>In both plans</h2><ul><li>The side-by-side check for Spanish, Portuguese and Chinese</li><li>Your own text and recordings in {`22`} more languages</li><li>Two signatures under every version, with a full record</li><li>One link and code for each sheet, and printing</li><li>Your approved sentences, used again</li></ul></section>
        <section><h2>Not included</h2><p>Translation. Twiceread doesn&apos;t write one and doesn&apos;t sell one. You bring your own translator, staff or agency.</p><h2>If you stop</h2><p>The plan ends with the month you paid for. Patients can still open what was approved, and you can still pull a sheet, read everything and download it.</p></section></div>
    </main>
  );
}
