import type { Metadata } from "next";
export const metadata: Metadata = { title: "Terms", alternates: { canonical: "/terms" } };
// DRAFT: needs a lawyer's review before launch, above all 45 CFR 92.201 on machine translation and qualified translators, and what a signature here means. The owner must add the company's name, address and governing law.
export default function Page() {
  return (
    <main className="page narrow"><h1>Terms</h1>
      <section><h2>What Twiceread is</h2><p>A place to compare a handout with its translation, to record who read and approved it, and to give patients the approved version. It doesn&apos;t translate and gives no medical advice.</p></section>
      <section><h2>What it can miss</h2><p>Many mistakes. A line that isn&apos;t held can still be wrong. Our own test is on the page &ldquo;What the check misses&rdquo;. Passing the check doesn&apos;t mean that a translation is right or that a sheet meets any law.</p></section>
      <section><h2>What stays with you</h2><p>What your sheets say, who is qualified to sign them, and what happens when a patient follows them. So do your duties under the rules on language access. Paper that you have printed stays out there until you collect it.</p></section>
      <section><h2>What you may not do with it</h2><p>Sign for someone else, put in a patient&apos;s record, or upload handouts that you have no right to copy or translate.</p></section>
      <section><h2>Your account and your data</h2><p>Use your own name, because it stands under what you sign. Keep your password safe. The sheets are yours, and we use them only to run the service for you.</p></section>
      <section><h2>Paying and stopping</h2><p>Plans run by the month. Stop whenever you like, and the plan ends with the month you paid for. You can still read and download your data after that.</p></section>
    </main>
  );
}
