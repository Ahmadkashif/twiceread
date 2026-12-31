/** Harder words we often see in handouts, and an everyday word for each. Written by us. It only points; a person rewrites. */
const EASY: [string, string][] = [
  ["administer(?:ed)?", "give"], ["adverse (?:reactions?|effects?|events?)", "side effects"], ["ambulat(?:e|ion)", "walk"], ["analgesics?", "pain medicine"], ["anticoagulants?", "blood thinner"], ["antipyretics?", "fever medicine"], ["approximately", "about"], ["assistance", "help"], ["bandage(?:d)? site", "bandage"],
  ["cease", "stop"], ["cephalgia", "headache"], ["commence", "start"], ["consume", "eat or drink"], ["contact your (?:physician|provider)", "call us"], ["contraindicated", "not safe for you"], ["discontinue", "stop"], ["dyspnea", "trouble breathing"], ["edema", "swelling"], ["elevate", "raise"], ["emesis", "vomiting"], ["erythema", "redness"], ["exacerbate", "make worse"], ["experience", "have"],
  ["febrile", "with a fever"], ["frequently", "often"], ["hypertension", "high blood pressure"], ["hyperglycemia", "high blood sugar"], ["hypoglycemia", "low blood sugar"], ["immediately", "right away"], ["in the event (?:of|that)", "if"], ["incision", "cut"], ["ingest", "swallow"], ["initiate", "start"], ["laceration", "cut"], ["medication regimen", "medicines"], ["monitor", "watch"], ["nausea", "feeling sick to your stomach"],
  ["obtain", "get"], ["ophthalmic", "for the eye"], ["orally", "by mouth"], ["otic", "for the ear"], ["persists?", "doesn't go away"], ["physician", "doctor"], ["post-?operative", "after surgery"], ["prior to", "before"], ["pruritus", "itching"], ["purulent", "with pus"], ["refrain from", "do not"], ["require", "need"], ["sufficient", "enough"], ["symptoms? persist", "you still feel sick"], ["syncope", "fainting"], ["topical(?:ly)?", "on the skin"], ["utilize", "use"], ["vertigo", "dizziness"],
  ["q\\.?d\\.?", "once a day"], ["b\\.?i\\.?d\\.?", "2 times a day"], ["t\\.?i\\.?d\\.?", "3 times a day"], ["q\\.?i\\.?d\\.?", "4 times a day"], ["prn|p\\.r\\.n\\.", "only when you need it"], ["npo", "do not eat or drink"], ["stat", "right away"],
];
export type Hint = { what: string; try: string };
export const LONG = 18;
export function hints(text: string): Hint[] {
  const out: Hint[] = [], n = text.match(/[\p{L}\d][\p{L}\d'’.,/-]*/gu)?.length ?? 0;
  if (n > LONG) out.push({ what: `${n} words in one sentence`, try: "Say it in two." });
  const found = EASY.flatMap(([w, easy]) => { const m = new RegExp(`(?<![\\p{L}\\d.])(?:${w})(?![\\p{L}\\d])`, "iu").exec(text); return m ? [{ word: m[0], at: m.index, easy }] : []; }).sort((a, b) => a.at - b.at || b.word.length - a.word.length);
  let end = 0;
  for (const f of found) if (f.at >= end) { out.push({ what: `“${f.word}”`, try: `Try “${f.easy}”.` }); end = f.at + f.word.length; }
  return out;
}
