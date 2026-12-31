import type { Metadata } from "next";
import { ContactForm } from "@/client/contact";
export const metadata: Metadata = { title: "Contact", alternates: { canonical: "/contact" } };
export default function Page() {
  return <main className="page two"><div><h1>Write to us</h1><ContactForm /></div><div><h2>Please leave patients out</h2><p>Don&apos;t put a patient&apos;s name or anything about their health in this form.</p><h2>Worth telling us</h2><ul><li>A mistake that the check let through, with both sentences.</li><li>A right line that it held.</li><li>A language you need compared, and who could test it with us.</li></ul></div></main>;
}
