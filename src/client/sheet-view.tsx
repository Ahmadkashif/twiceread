import type { ReactNode } from "react";
import type { Line } from "@/engine/sheet";
/** A sheet as it is read: a title, headings, paragraphs and bullets. `beside` puts a second text under each line. */
export function SheetView({ lines, lang, rtl, top = "h1" }: { lines: (Line & { show: string; beside?: string })[]; lang: string; rtl?: boolean; top?: "h1" | "h2" }) {
  const out: ReactNode[] = []; let list: ReactNode[] = [], Top = top;
  const flush = () => { if (list.length) { out.push(<ul key={`u${out.length}`}>{list}</ul>); list = []; } };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]!, group = [l]; while (lines[i + 1]?.more) group.push(lines[++i]!);
    const body = group.map((g, k) => <span key={g.id}>{k > 0 && " "}{g.show}{g.beside && <span className="beside" lang="en" dir="ltr">{g.beside}</span>}</span>);
    if (l.kind === "li") { list.push(<li key={l.id}>{body}</li>); continue; }
    flush();
    out.push(l.kind === "t" ? <Top key={l.id}>{body}</Top> : l.kind === "h" ? <h2 key={l.id}>{body}</h2> : <p key={l.id}>{body}</p>);
  }
  flush();
  return <article className="sheet" lang={lang === "zh" ? "zh-Hans" : lang === "mix" || lang === "und" ? undefined : lang} dir={rtl ? "rtl" : undefined}>{out}</article>;
}
