import type { Metadata } from "next";
export const metadata: Metadata = { title: "Privacy", alternates: { canonical: "/privacy" } };
// DRAFT: needs a lawyer's review before launch. The owner must add the company's name and address.
export default function Page() {
  return (
    <main className="page narrow"><h1>Privacy</h1>
      <section><h2>If you opened a sheet from your clinic</h2><p>You see the sheet and nothing is asked of you. The page sets no cookies. We don&apos;t record who you are, which language you chose or how long you read. We keep the time when a link was last opened. To stop misuse, we count visits by internet address for up to an hour.</p></section>
      <section><h2>What a clinic keeps here</h2><p>Handouts, translations, recordings of the people who read them aloud, the names and qualifications of those who sign, and a history of changes. Twiceread is made for general handouts. Please don&apos;t put a patient&apos;s name or record in one.</p></section>
      <section><h2>If you have an account</h2><p>We keep your name, your email address, a scrambled form of your password, and what you changed and when. If you sign a sheet, everyone who has its link can see your name and your qualification. We also keep what you write on the contact page, so we can answer.</p></section>
      <section><h2>Who sees it</h2><p>The people in your workspace, and anyone with the link of an approved sheet. The comparison runs on our own server, and your text goes to no AI company or translation service. If you pay, Stripe handles your card and we never see its number. Emails go through our mail provider. We don&apos;t sell data, show ads or use tracking cookies. If a court orders us to hand data over, we will tell you unless the law forbids it.</p></section>
      <section><h2>Cookies</h2><p>One, to keep you signed in.</p></section>
      <section><h2>Getting it out and deleting it</h2><p>An owner can download everything and can delete the workspace. Deleting removes it at once from the live system, and from backups as they are replaced. Sample workspaces are deleted after 24 hours.</p></section>
    </main>
  );
}
