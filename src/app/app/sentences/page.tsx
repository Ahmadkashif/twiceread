import type { Metadata } from "next";
import Link from "next/link";
import { LANGUAGES, language } from "@/engine/languages";
import { linesOf, overview, phrasesOf } from "@/product/desk";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Our sentences" };
export default async function Page({ searchParams }: PageProps<"/app/sentences">) {
  const ws = await pageWorkspace(), { l, q = "" } = await searchParams, banks = LANGUAGES.map((x) => ({ x, list: phrasesOf(ws, x.code) })).filter((b) => b.list.length), now = banks.find((b) => b.x.code === l) ?? banks[0], find = String(q).toLowerCase().trim();
  const used = new Map<string, number>(); for (const { sheet } of overview(ws)) for (const line of linesOf(sheet)) used.set(line.text, (used.get(line.text) ?? 0) + 1);
  const list = now?.list.filter((p) => !find || `${p.english} ${p.other}`.toLowerCase().includes(find)) ?? [];
  return (
    <>
      <h1>Our sentences</h1>
      <p>Every sentence that two people have signed. When a new sheet has the same English, to the letter, you can use the translation again with one tap. The translator still reads it in its new place.</p>
      {!now ? <p>Nothing here yet. The first approved translation fills this page.</p> : <>
        <p className="row">{banks.map((b) => <Link key={b.x.code} href={`/app/sentences?l=${b.x.code}`} aria-current={b === now ? "page" : undefined}>{b.x.name} ({b.list.length})</Link>)}</p>
        <form method="get" className="row"><input type="hidden" name="l" value={now.x.code} /><label htmlFor="q">Find</label><input id="q" name="q" type="search" defaultValue={String(q)} style={{ maxWidth: "18rem" }} /><button className="quiet">Search</button></form>
        {list.length === 0 && <p>No sentence with those words.</p>}
        {list.length > 0 && <div className="wide" role="region" aria-label="Approved sentences" tabIndex={0}><table><thead><tr><th scope="col">English</th><th scope="col">{language(now.x.code).name}</th><th scope="col">Sheets with this English</th><th scope="col">Signed by</th></tr></thead><tbody>{list.slice(0, 500).map((p) => <tr key={p.id}><td>{p.english}</td><td lang={now.x.code} dir={now.x.rtl ? "rtl" : undefined}>{p.other}</td><td>{used.get(p.english) ?? 0}</td><td>{p.approved_by}, {p.created_at.slice(0, 10)}</td></tr>)}</tbody></table></div>}
        {list.length > 500 && <p>The first 500 are shown. Search for the rest.</p>}
      </>}
    </>
  );
}
