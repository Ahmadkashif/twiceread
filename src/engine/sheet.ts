export type Line = { id: string; kind: "t" | "h" | "p" | "li"; text: string; /** Goes on in the same paragraph or bullet as the line before. */ more?: boolean };
type Loose = Omit<Line, "id">;

const SHORT = /(?:^|[\s(])(?:dr|mr|mrs|ms|st|no|vs|e\.g|i\.e|a\.m|p\.m|approx|tel|ext|fig|oz|lb|tsp|tbsp|mg|ml|hr|min|jr|sr|[a-z])\.$/i;
/** One sentence for each row, so that both languages can be compared line by line. */
export function sentences(text: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (const m of text.matchAll(/[.!?]["”’)]*\s+(?=["“(¿¡]?[\p{Lu}\d])/gu)) {
    const end = m.index! + m[0].length, piece = text.slice(from, end).trim();
    if (SHORT.test(text.slice(from, m.index! + 1)) && !/[ap]\.m\.$/i.test(text.slice(from, m.index! + 1))) continue;
    if (/^\d+[.)]$/.test(piece)) continue;
    out.push(piece); from = end;
  }
  const last = text.slice(from).trim();
  return last ? [...out, last] : out;
}

/** Reads a handout typed or pasted as plain text. The first line is the title. */
export function parse(text: string): Loose[] {
  const rows = text.replace(/\r\n?/g, "\n").replace(/[\u200b\ufeff\u00ad]/g, "").split("\n").map((l) => l.replace(/[\t\u00a0 ]+/g, " ").trim()).filter(Boolean), out: Loose[] = [];
  rows.forEach((raw, i) => {
    if (i === 0) { out.push({ kind: "t", text: raw.replace(/^#+\s*/, "") }); return; }
    const bullet = /^(?:[-*•·▪◦‣]|\d{1,2}[.)])\s+/.exec(raw), head = /^#+\s*/.exec(raw);
    if (head) { out.push({ kind: "h", text: raw.slice(head[0].length) }); return; }
    const body = bullet ? raw.slice(/^\d/.test(bullet[0]) ? 0 : bullet[0].length) : raw;
    if (!bullet && i < rows.length - 1 && body.split(" ").length <= 8 && !/[.!?;,]$/.test(body)) { out.push({ kind: "h", text: body }); return; }
    sentences(body).forEach((s, k) => out.push({ kind: bullet ? "li" : "p", text: s, ...(k ? { more: true } : {}) }));
  });
  return out.filter((l) => l.text);
}
/** The same handout as text again, for the edit box. parse(write(lines)) gives the same lines back. */
export function write(lines: Loose[]): string {
  let out = "";
  lines.forEach((l, i) => { out += i === 0 ? l.text : l.more ? ` ${l.text}` : `${l.kind === "li" && lines[i - 1]!.kind === "li" ? "\n" : "\n\n"}${l.kind === "h" ? "# " : l.kind === "li" && !/^\d{1,2}[.)]\s/.test(l.text) ? "- " : ""}${l.text}`; });
  return out;
}

const words = (t: string) => t.toLowerCase().match(/[\p{L}\d]+(?:[.,/:]\d+)*/gu) ?? [];
/** 0 to 1: how many words two sentences share. */
export function alike(a: string, b: string): number {
  const x = words(a), y = words(b), rest = [...y]; let same = 0;
  for (const w of x) { const i = rest.indexOf(w); if (i >= 0) { same++; rest.splice(i, 1); } }
  return x.length + y.length ? (2 * same) / (x.length + y.length) : 0;
}

/** Gives new lines the ids of the old ones they came from, so that a translation stays beside its sentence. */
export function carry(old: Line[], now: Loose[], newId: () => string): Line[] {
  const n = old.length, m = now.length, best = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const worth = (i: number, j: number) => { if (old[i]!.text === now[j]!.text) return 1.01; const a = alike(old[i]!.text, now[j]!.text); return a >= 0.5 ? a * 0.8 : 0; };
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) { const w = worth(i, j); best[i]![j] = Math.max(best[i + 1]![j]!, best[i]![j + 1]!, w ? w + best[i + 1]![j + 1]! : 0); }
  const ids = new Map<number, string>();
  for (let i = 0, j = 0; i < n && j < m;) { const w = worth(i, j); if (w && best[i]![j] === w + best[i + 1]![j + 1]!) ids.set(j++, old[i++]!.id); else if (best[i + 1]![j]! >= best[i]![j + 1]!) i++; else j++; }
  return now.map((l, j) => ({ id: ids.get(j) ?? newId(), ...l }));
}

export type Piece = { text: string; new: boolean };
/** The words of `now` that are not in `was`, in order. Used to show what a near match or an edit changed. */
export function changes(was: string, now: string): Piece[] {
  const cut = (t: string) => t.match(/\s+|[^\s]+/g) ?? [], a = cut(was).filter((x) => x.trim()), b = cut(now), solid = b.map((x, i) => [x, i] as const).filter(([x]) => x.trim());
  const best = Array.from({ length: a.length + 1 }, () => new Int32Array(solid.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = solid.length - 1; j >= 0; j--) best[i]![j] = a[i] === solid[j]![0] ? best[i + 1]![j + 1]! + 1 : Math.max(best[i + 1]![j]!, best[i]![j + 1]!);
  const kept = new Set<number>();
  for (let i = 0, j = 0; i < a.length && j < solid.length;) if (a[i] === solid[j]![0]) { kept.add(solid[j]![1]); i++; j++; } else if (best[i + 1]![j]! >= best[i]![j + 1]!) i++; else j++;
  return b.map((text, i) => ({ text, new: !!text.trim() && !kept.has(i) }));
}

export type Known = { english: string; other: string };
/** An approved sentence is used again only when the English is the same to the letter. Anything else is a suggestion. */
export const exact = <T extends Known>(english: string, bank: T[]): T | undefined => bank.find((k) => k.english === english);
export const near = <T extends Known>(english: string, bank: T[], many = 2): T[] =>
  bank.map((k) => [alike(english, k.english), k] as const).filter(([a, k]) => a >= 0.6 && k.english !== english).sort((x, y) => y[0] - x[0]).slice(0, many).map(([, k]) => k);
