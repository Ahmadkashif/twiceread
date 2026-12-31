import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WriteSheet } from "@/client/write-sheet";
import { language } from "@/engine/languages";
import { write } from "@/engine/sheet";
import { editionsOf, getSheet, linesOf, liveNow, type Printed, versionsOf } from "@/product/desk";
import { Oops } from "@/server/errors";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Change the English" };
export default async function Page({ params, searchParams }: PageProps<"/app/sheets/[id]/edit">) {
  const ws = await pageWorkspace(), { id } = await params, { version } = await searchParams;
  let s; try { s = getSheet(ws, id); } catch (e) { if (e instanceof Oops) notFound(); throw e; }
  const all = versionsOf(ws, id), live = all.filter((v) => liveNow(ws, v, s)), old = version ? editionsOf(ws, all[0]!.id).find((e) => String(e.no) === version) : undefined;
  return (
    <>
      <p className="back"><Link href={`/app/sheets/${id}`}>{s.title}</Link></p>
      <h1>Change the English</h1>
      {live.length > 0 && <p className="note">Patients can open this now in {live.map((v) => language(v.lang).name).join(", ")}. When you save a change, all of them come down, and the link shows your phone number until the new words are signed. Lines you don&apos;t touch keep their translation and their tick.</p>}
      {old && <p className="note">The box holds the words of version {old.no}. Nothing changes until you save.</p>}
      <WriteSheet id={id} text={write(old ? (JSON.parse(old.content) as Printed).lines : linesOf(s))} was={s.updated_at} />
    </>
  );
}
