import Link from "next/link";
import type { ReactNode } from "react";
import { Do } from "@/client/account-forms";
import { Logo } from "@/client/logo";
import { Menu } from "@/client/menu";
import { pageWorkspace } from "@/server/page";
import { standing } from "@/server/plans";
import { dayOf } from "@/server/zone";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const ws = await pageWorkspace();
  const { state, trialEndsAt, billing } = standing(ws.id);
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <header className="app-head">
        <Link href="/app" className="logo" aria-label="Twiceread, your sheets"><Logo /></Link>
        <Menu><nav aria-label="Main">
          {[["/app", "Sheets"], ["/app/outdated", "Out of date"], ["/app/sentences", "Our sentences"], ["/app/people", "People"], ["/app/history", "History"], ["/app/settings", "Workspace"], ...(ws.sample ? [] : [["/app/account", "Account"]])].map(([h, t]) => <Link key={h} href={h!}>{t}</Link>)}
        </nav>
        {!ws.sample && <Do path="/api/auth/sign-out" then="/">Sign out</Do>}</Menu>
      </header>
      {state === "sample" && <p role="note" className="band">This is sample data: a made-up clinic with made-up people. No native speaker has read the translations, so don&apos;t use them. Deleted after 24 hours. <Link href="/sign-up">Create an account to use your own</Link></p>}
      {state === "trial" && billing && <p role="note" className="band">Free trial until {dayOf(ws, trialEndsAt)}. <Link href="/app/settings#plan">See plans</Link></p>}
      {state === "ended" && <p role="note" className="band">Your free trial has ended. Approved sheets stay open to patients, and you can pull them, read everything and export it. <Link href="/app/settings#plan">Choose a plan to make changes</Link></p>}
      <main id="main" className="app">{children}</main>
    </>
  );
}
