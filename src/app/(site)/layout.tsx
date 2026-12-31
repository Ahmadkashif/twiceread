import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/client/logo";
import { Menu } from "@/client/menu";
import "./site.css";

// The public address is only known when the server runs, so these pages are made on request.
export const dynamic = "force-dynamic";
const main = [["/how-it-works", "How it works"], ["/method", "What the check misses"], ["/pricing", "Pricing"]], rest = [["/help", "Help"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]];
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <header className="site-head"><Link href="/" className="logo" aria-label="Twiceread, home"><Logo /></Link><Menu><nav aria-label="Main">{[...main, ["/sign-in", "Sign in"]].map(([h, t]) => <Link key={h} href={h!}>{t}</Link>)}</nav></Menu></header>
      <div id="main" className="site">{children}</div>
      <footer className="site-foot"><p>Two people read it before a patient does.</p><nav aria-label="Footer">{[...main, ...rest].map(([h, t]) => <Link key={h} href={h!}>{t}</Link>)}</nav></footer>
    </>
  );
}
