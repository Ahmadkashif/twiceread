import { type Difference, KINDS } from "./check.ts";
import type { Step } from "./state.ts";
import type { Mark } from "./marks.ts";

/** One plain sentence for one difference. */
export function tell(d: Difference): string {
  if (d.kind === "english") return `“${d.other}” is still in English.`;
  const e = d.kind === "not" && d.english === "not" ? "do not" : d.english;
  if (e && d.other) return `The English says “${e}”. This line says “${d.other}”.`;
  if (e) return `The English says “${e}”. This line doesn’t.`;
  if (d.other) return `This line says “${d.other}”. The English doesn’t.`;
  return `${KINDS[d.kind]} doesn’t match.`;
}
const s = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export function stepText(st: { step: Step; empty: number; held: number; unread: number; staleAudio: boolean }, no?: number | null): string {
  switch (st.step) {
    case "write": return `${s(st.empty, "line needs", "lines need")} a translation`;
    case "settle": return `Held: ${s(st.held, "line differs", "lines differ")}`;
    case "record": return st.staleAudio ? "The recording is out of date" : "Needs a recording";
    case "read": return `${s(st.unread, "line", "lines")} left for the translator to read`;
    case "translator": return "Ready for the translator to sign";
    case "clinician": return "Waits for a clinician";
    case "live": return `Approved, version ${no ?? 1}`;
  }
}
/** Cuts a text into marked and unmarked pieces. */
export function pieces(text: string, list: Mark[]): { text: string; what: Mark["what"] | null }[] {
  const out: { text: string; what: Mark["what"] | null }[] = []; let from = 0;
  for (const m of list) { if (m.at[0] > from) out.push({ text: text.slice(from, m.at[0]), what: null }); out.push({ text: text.slice(...m.at), what: m.what }); from = m.at[1]; }
  if (from < text.length) out.push({ text: text.slice(from), what: null });
  return out;
}
