import type { Checked } from "./words.ts";

/**
 * "Stop taking it" and "do not stop taking it" turn a medicine around, so they have a rule of their own.
 * way: "stop" or "go on". sure: an instruction that the other language must have too. The rest only allows one,
 * as in "until the bleeding stops". missed: "if you miss a dose", which is no instruction. not: said with a "do not". bare: "deje la crema" can also mean "leave the cream on".
 */
export type Stop = { way: "stop" | "go"; sure: boolean; not: boolean; bare: boolean; missed: boolean; at: [number, number] };
type Rules = {
  /** Words that stop something. */
  sure: string; soft: string; bare?: string;
  /** After a stop word: the bleeding, the spread, the pain. That is no instruction about a medicine. */
  ends: string;
  go: string;
  /** A "do not" that reaches a stop word, and what may stand between them. */
  not: string;
  /** A plain "do not take", which can stand in for "stop taking". */
  clear: string;
};
const L = "(?<![\\p{L}\\d])", R = "(?![\\p{L}\\d])";

/**
 * "Hold", "skip", "pause" and "come off" stop something only with a medicine, a dose or a treatment beside them.
 * near: words that may stand between. it: the medicine was named before. other: "hold the pill under your tongue".
 */
type Hold = { words: string; med: string; near: string; it?: string; other?: string; miss: string; dose: string; not: string; when: string };
const EN_MED = "(?:doses?|medicines?|medications?|meds|pills?|tablets?|capsules?|insulin|antibiotics?|aspirin|ibuprofen|acetaminophen|tylenol|advil|naproxen|(?:blood )?thinners?|warfarin|coumadin|eliquis|xarelto|plavix|ozempic|metformin|steroids?|prednisone|vitamins?|supplements?|treatments?|therapy|chemo(?:therapy)?|dialysis|radiation|injections?|shots?|inhalers?|drops|creams?|ointments?|patch(?:es)?|drugs?|\\p{L}{3,}(?:pril|sartan|olol|statin|formin|gliflozin|gliptin|xaban|cillin|mycin|azole|parin|tidine|zepam|semide|thiazide))";
const ES_MED = "(?:dosis|medicinas?|medicamentos?|remedios?|pastillas?|píldoras?|tabletas?|comprimidos?|cápsulas?|insulina|antibióticos?|aspirina|ibuprofeno|anticoagulantes?|warfarina|metformina|diuréticos?|esteroides|corticoides|vitaminas?|suplementos?|tratamientos?|terapia|quimioterapia|diálisis|radiación|inyecci\\p{L}+|inhalador|gotas|cremas?|pomadas?|parches?|tomas?)";
const PT_MED = "(?:doses?|remédios?|medicamentos?|comprimidos?|pílulas?|cápsulas?|insulina|antibióticos?|aspirina|ibuprofeno|anticoagulantes?|varfarina|metformina|diuréticos?|esteroides|corticoides|vitaminas?|suplementos?|tratamentos?|terapia|quimioterapia|diálise|radioterapia|inje\\p{L}+|inalador|bombinha|gotas|cremes?|pomadas?|adesivos?)";
const ZH_MED = "(?:剂|药|服|胰岛素|注射|打针|针|治疗|疗程|化疗|透析|阿司匹林|布洛芬|华法林|二甲双胍|维生素|激素|类固醇)";
/** "Hold" with the hands, later in the sentence: "hold the inhaler upright". Such a "hold" is not marked either. */
export const GRIP = "[^.;!?]{0,40}(?<!\\p{L})(?:breath|still|pressure|upright|in place|closed|open|seconds?|minutes?|mouth|hands?|against|down|level|steady|under|over|above|gently|firmly|tightly)(?!\\p{L})";
const HOLD: Record<Checked, Hold> = {
  en: {
    words: "held|hold(?:\\s+off)?(?:\\s+on)?|holding(?:\\s+off)?(?:\\s+on)?|withhold|skip(?:s|ped|ping)?|paus(?:e|es|ed|ing)|suspend|interrupt|(?:com|go|gett?|wean|taper)(?:e|ing)?\\s+off(?:\\s+of)?|leav(?:e|ing)\\s+out|go(?:ing)?\\s+without|take\\s+a\\s+break\\s+from",
    med: EN_MED, near: "(?:\\s+(?!(?:and|or|then|to|with|if|when|while|until|before|after|in|on|of|for|from|at|under|over|so|but)\\s)[\\p{L}'’-]+){0,4}?\\s+", it: "\\s+(?:it|them|that one|this one)(?!\\p{L})",
    other: "\\s+(?:upright|in place|steady|still|level|above|gently|firmly|tightly|down|up|in your (?:mouth|hand)|in (?:one|the other|the) hand|under|against|between|near|over|inside|pens?|bottles?|syringes?|vials?|cups?|an? (?:inch|angle)|to your|on your (?:tongue|skin|arm|leg)|(?:for\\s+)?(?:about\\s+)?\\p{L}*\\d*\\s*(?:seconds?|minutes?))",
    miss: "miss(?:es|ed)?|forgets?|forgot", dose: "(?:\\s+(?:to\\s+take))?(?:\\s+(?:a|an|any|one|your|the))?(?:\\s+\\p{L}+)?\\s+doses?", not: "not\\s+to|avoid", when: "(?:if|when) you(?:\\s+(?:have|accidentally))?\\s+",
  },
  es: {
    words: "omit(?:a|an|e|en|ir)(?:l[oae]s?)?|s[aá]lt(?:e|en|a|ar)(?:se)?(?:l[oae]s?)?|paus(?:e|en|ar)|(?:haga|hacer|tome|tómese)\\s+una\\s+pausa|quedarse\\s+sin|qued(?:e|en)\\s+sin|prescind(?:a|ir)\\s+de",
    med: ES_MED, near: "(?:\\s+(?!(?:y|o|si|cuando|para|por|después|antes)\\s)\\p{L}+){0,4}?\\s+", it: "", miss: "olvid\\p{L}*|pierd\\p{L}*|omitió|saltó|pasó|pasa", dose: "(?:\\s+(?:tomar))?(?:\\s+(?:una|la|alguna|ninguna|su))?\\s+(?:dosis|toma)", not: "evit\\p{L}*", when: "(?:si|cuando)\\s+(?:usted\\s+)?(?:se\\s+)?",
  },
  pt: {
    words: "omit(?:a|am|ir)(?:-l?[oa]s?)?|pul(?:e|em|ar)(?:-l?[oa]s?)?|salt(?:e|em|ar)|paus(?:e|em|ar)|(?:faça|fazer|dê)\\s+uma\\s+pausa|fi(?:que|car|quem)\\s+sem",
    med: PT_MED, near: "(?:\\s+(?!(?:e|ou|se|quando|para|por|depois|antes)\\s)\\p{L}+){0,4}?\\s+", it: "", miss: "esque\\p{L}*|perde\\p{L}*|pulou|omitiu", dose: "(?:\\s+(?:de\\s+)?tomar)?(?:\\s+(?:uma|a|alguma|nenhuma|sua))?\\s+doses?", not: "evit\\p{L}*", when: "(?:se|quando)\\s+(?:você\\s+)?",
  },
  zh: { words: "跳过|略过|省略|暂停|暂缓|停(?=一次|一剂|两天|几天)", med: ZH_MED, near: "[^。，；]{0,8}?", miss: "漏服|漏吃|漏用|漏打|漏掉|错过|忘记服|忘了服|忘记吃|忘了吃", dose: "", not: "避免", when: "(?:如果|若|如|万一)(?:您|你)?(?:不小心)?" },
};

const EN_ENDS = "bleed\\p{L}*|blood(?!\\s+(?:thinner|pressure|sugar))|spread\\p{L}*|infections?|virus\\p{L}*|germs?|pain|hurting|itch\\p{L}*|nausea|diarrhea|swelling|fever|cough\\p{L}*|vomit\\p{L}*|crying|shaking|sneez\\p{L}*|pandemic|epidemic|transmission|outbreaks?|diseases?|replicat\\p{L}*|growth|growing|leak\\p{L}*|hiccups|working|production";
const EN_NOT = "(?:not|never|cannot|\\p{L}+n['’]t)(?:\\s+(?:ever|just|be|need to|have to|try to|want to|\\p{L}+ly))*(?:(?:\\s+\\p{L}+){1,5}?,?\\s+or|(?:\\s+\\p{L}+,)+(?=\\s+\\p{L}+,?\\s+(?:or\\s|\\p{L}+,\\s+or\\s)))?";
const ES_INF = "(?:\\p{L}+\\s+)?\\p{L}*[aeií]r(?:se|me|te|les?)?(?:l[oae]s?)?", ES_END = "sangr\\p{L}*|hemorragia|respir\\p{L}*|vomit\\p{L}*|tos\\p{L}*|dol\\p{L}*|hinch\\p{L}*|inflam\\p{L}*|funcion\\p{L}*|llor\\p{L}*|propag\\p{L}*|contagi\\p{L}*|transmi\\p{L}*|infecci\\p{L}*|crec\\p{L}*|circul\\p{L}*|virus|pandemia|epidemia|brotes?|enfermedad\\p{L}*|picar\\p{L}*|picazón";
const PT_INF = "(?:\\p{L}+\\s+)?\\p{L}*(?:[aeio]r|ôr|[áêéí](?=-))(?:-(?:se|l?[oae]s?|lhes?))?", PT_END = "sangr\\p{L}*|hemorragia|respirar|vomit\\p{L}*|toss\\p{L}*|do(?:r|res|er)|inch\\p{L}*|funcionar|chorar|propaga\\p{L}*|dissemina\\p{L}*|contágio|transmi\\p{L}*|infec\\p{L}*|crescer|circular|vírus|pandemia|epidemia|surtos?|doenças?|coçar|coceira|vazar";
const ZH_NOT = "(?:不要|请勿|切勿|勿|别|不得|不能|不可以?|不应该?|不该|不需要?|无需|无须|不必|不用|不许|不宜|避免|绝不|不(?=停[药用服止]))";

const RULES: Record<Checked, Rules> = {
  en: {
    sure: "(?<!non-)(?<!(?:bus|truck|rest|pit|train|first|last|next|each|every|one|multiple|many|a|the)\\s)(?:stop|quit|discontinue|cease|stopping|quitting|discontinuing|(?<=(?:must|should|to)\\s(?:not\\s)?be\\s)(?:stopped|discontinued)|(?:stops|stopped)(?=\\s+\\p{L}+ing(?!\\p{L})))(?!\\s+(?:by|over|off|signs?|lights?)(?!\\p{L}))(?!\\s+(?:in )?at (?:the|our) (?!first sign))",
    soft: "stop|stops|stopped|discontinued|ceased?|ceases|shut(?:ting)? down|interrupt\\p{L}*|disrupt\\p{L}*|suspend\\p{L}*|suspension|terminat\\p{L}*|halt\\p{L}*|paus(?:e|es|ed|ing)",
    ends: `(?:\\s+(?!\\p{L}+ing(?!\\p{L}))\\p{L}+){0,2}?\\s+(?:${EN_ENDS})${R}(?!\\s+(?:medicines?|medications?|pills?|drugs?|creams?|treatment))|(?:\\s+(?!\\p{L}+ing(?!\\p{L}))\\p{L}+){1,3}\\s+from(?!\\p{L})`,
    go: "(?:keeps?|continues?)(?:\\s+on)?\\s+(?:to\\s+\\p{L}+|\\p{L}+ing)|continue\\s+(?:your|the|this|these|it|with)",
    not: EN_NOT,
    clear: "(?:not|never|cannot|\\p{L}+n['’]t)\\s+(?:\\p{L}+\\s+){0,2}?(?:tak|us|eat|drink|smok|giv|appl|put|inject|driv|wear|exercis|breastfe|lift|swim|do|breath)\\p{L}*|avoid\\p{L}*",
  },
  es: {
    sure: `dej\\p{L}*(?:\\s+(?:\\p{L}+mente|ya|de inmediato))?\\s+de(?=\\s+${ES_INF}${R})|para\\s+de(?=\\s+${ES_INF}${R})|(?<!se\\s)pare|(?<!se\\s)paren|parar|det[eé]ng\\p{L}*|detener\\p{L}*|susp[eé]nd(?:a|an|e|en|er)(?:l[oae]s?)?|interr[uú]mp(?:a|an|e|en|ir)(?:l[oae]s?)?|d[ei]scontin(?:úe|úen|uar)(?:l[oae]s?)?|abandon(?:e|en|ar)(?:l[oae]s?)?`,
    soft: "suspend\\p{L}*|interrump\\p{L}*|detien\\p{L}*|deten\\p{L}*|ces(?:a|e|en|ar|ó|an)|paró|paran",
    bare: "(?:dej(?:e|en|es|a|an|ar|ó|ado|ando)|déj\\p{L}*|dejar?l[oae]s?|dejarl[oae]s?)(?!\\s+(?:que|pasar|un mensaje))",
    ends: `(?:\\s+(?:de|el|la|los|las|su|un|una|cualquier|toda?))*\\s+(?:${ES_END})${R}`,
    go: "(?:siga|sigan|sigue|seguir|continúen?|continúa|continuar)\\s+(?:\\p{L}+\\s+)?\\p{L}*(?:[aáií]|ié|ie|yé|ye)ndo\\p{L}*|(?:continúen?|continuar)\\s+(?:con|el|la|los|las|su|sus|este|esta)",
    not: "(?:no|nunca|jamás|sin|ni|tampoco)(?:\\s+(?:se|l[oae]s?|les?|me|te|deben?|deberían?|pueden?|hay|tienen?|necesitan?|que|de repente|es necesario|hace falta|\\p{L}+mente))*(?:(?:\\s+\\p{L}+){1,5}?,?\\s+(?:o|ni)|(?:\\s+\\p{L}+,)+(?=\\s+\\p{L}+(?:\\s+de\\s+\\p{L}+)?,?\\s+(?:o|ni)\\s))?",
    clear: "(?:no|nunca|tampoco)\\s+(?:(?:l[oae]s?|les?|se|deben?|pueden?|vuelva|a|más|tiene que)\\s+)*(?:tom|us[ea]|com[ae]|beb|fum|hag|hacer|dé|dar|administr|apliq|aplic|inyect|pong|consum|manej|amamant|respir)\\p{L}*|evit\\p{L}*",
  },
  pt: {
    sure: `(?:par(?:e|em|ar|ou|ando)|deix(?:e|em|ar|ou|a|ando))(?:\\s+(?:\\p{L}+mente|já|de imediato))?\\s+de(?=\\s+${PT_INF}${R})|para\\s+de(?=\\s+${PT_INF}${R})|pare|parem|parar|interromp(?:a|am|e|er)(?:-\\p{L}+)?|interrompê-l[oa]s?|suspend(?:a|am|e|er)(?:-\\p{L}+)?|suspendê-l[oa]s?|descontinu(?:e|em|ar)|descontinuá-l[oa]s?|abandon(?:e|em|ar)(?:-\\p{L}+)?`,
    soft: "parou|param|parado|suspens\\p{L}*|suspend\\p{L}*|interromp\\p{L}*|cess\\p{L}*",
    bare: "(?:deix(?:e|em|ar|ou|a|ando)|largu?(?:e|em|ar))(?:-l?[oa]s?)?(?!\\s+que)",
    ends: `(?:\\s+(?:de|o|a|os|as|seu|sua|um|uma|qualquer))*\\s+(?:${PT_END})${R}`,
    go: "(?:continu(?:e|em|ar|a)|siga|sigam)\\s+(?:a\\s+)?\\p{L}*(?:ndo|[aeio]r|ôr|[áêéí](?=-))(?:-l?[oa]s?)?|continu(?:e|em|ar)\\s+(?:com|o|a|os|as|seu|sua|este|esta)",
    not: "(?:não|nunca|jamais|sem|nem|tampouco)(?:\\s+(?:se|[oa]s?|lhes?|devem?|deveria|podem?|precisam?|tem|têm|que|de|repente|é necessário|é preciso|\\p{L}+mente))*(?:(?:\\s+\\p{L}+){1,5}?,?\\s+(?:ou|nem)|(?:\\s+\\p{L}+,)+(?=\\s+\\p{L}+(?:\\s+de\\s+\\p{L}+)?,?\\s+(?:ou|nem)\\s))?",
    clear: "(?:não|nunca|tampouco)\\s+(?:(?:[oa]s?|lhes?|se|devem?|podem?|volte|mais)\\s+)*(?:tom|us[ea]|com[ae]|beb|fum|faç|fazer|dê|dar|administr|apliqu|aplic|injet|ponha|coloqu|consum|dirij|amament|respir)\\p{L}*|evit\\p{L}*",
  },
  zh: {
    sure: "停止|停用|停药|停服|停吃|停喝|停掉|停食|中止|终止|戒烟|戒酒|戒掉|戒除|(?:不要|请勿|切勿|勿|别|不得|不可|不应)再(?!次)",
    soft: "暂停|中断|停(?![车留靠滞泊电])|(?<![防禁阻截为制废静举停中终])止(?![痛咳泻疼吐境])",
    ends: "\\s*(?:出血|流血|呼吸|咳|呕|传播|扩散|蔓延|工作|生长|复制|感染|运[作行])",
    go: "继续|接着(?=[服吃用])|坚持(?=[服用吃使锻治打做])|持续(?=[服用吃使])",
    not: `${ZH_NOT}[^。，；,.;！!就请时则后应并且而然但]{0,8}?`,
    clear: "(?:不要|请勿|切勿|勿|别|不得|不能|不可|不应|避免|禁止|不再|没有|暂不|先不|暂时不)[^。，；]{0,5}?(?:服|吃|用|喝|饮|吸|抽|给|涂|注射|进食|打|穿|做|锻炼|运动|开车|流血|出血)",
  },
};

/** `text` must be flat (lower case, same length). Returns what it says about stopping, in order. */
export function stops(text: string, lang: Checked): Stop[] {
  const x = RULES[lang], zh = lang === "zh", l = zh ? "" : L, r = zh ? "" : R, gap = zh ? "" : "\\s+", out: Stop[] = [];
  let s = text; const blank = (at: Stop["at"]) => { s = s.slice(0, at[0]) + "\u0001".repeat(at[1] - at[0]) + s.slice(at[1]); };
  const pull = (words: string, way: Stop["way"], sure: boolean, bare = false) => {
    for (const m of [...s.matchAll(new RegExp(`${l}(${x.not}${gap})?(${words})${r}`, "gu"))]) {
      const at: Stop["at"] = [m.index!, m.index! + m[0].length], not = m[1] !== undefined;
      const ends = way === "stop" && new RegExp(`^(?:${x.ends})`, "u").test(s.slice(at[1]))
        || (way === "stop" && lang === "en" && new RegExp(`${L}(?:${EN_ENDS})(?:\\s+(?:does|do|did|will|has|have|is|to|it|\\p{L}+ly)){0,2}\\s+$`, "u").test(s.slice(0, at[0])));
      // "Stops breathing" is no instruction, but it must not get lost either.
      const breath = lang === "en" && ends === false && /breath/.test(s.slice(at[1], at[1] + 12));
      out.push({ way: not ? (way === "stop" ? "go" : "stop") : way, sure: (sure && !ends) || breath || (way === "go" && not), not, bare, missed: false, at });
      blank(at);
    }
  };
  const h = HOLD[lang], named = new RegExp(`${l}(?:${h.med}${r}|(?:${h.miss})${h.dose || r})`, "u").test(s);
  const isHold = (rest: string) => !(h.other && new RegExp(`^${h.near}${h.med}${h.other}`, "u").test(rest)) && new RegExp(`^${h.near}${h.med}${r}`, "u").test(rest);
  for (const m of [...s.matchAll(new RegExp(`${l}((?:${x.not}|${h.not})${gap})?(${h.words})${r}`, "gu"))]) {
    const at: Stop["at"] = [m.index!, m.index! + m[0].length], rest = s.slice(at[1]), hold = lang === "en" && /^h[oe]ld/.test(m[2]), before = lang === "en" && new RegExp(`${EN_MED}\\s+(?:should|must|needs? to|has to|have to)(?:\\s+not)?\\s+be\\s+$`, "u").test(s.slice(0, at[0]));
    // "It" is clear after "skip", not after "hold": "shake the inhaler and hold it upright". In the others the word itself ends in "it".
    const it = named && (h.it ? !hold && new RegExp(`^${h.it}`, "u").test(rest) : h.it === "" && /(?:l[oae]s?|-l?[oa]s?)$/u.test(m[2]));
    const not = m[1] !== undefined, missed = !not && !!h.when && new RegExp(`${l}${h.when}$`, "u").test(s.slice(0, at[0])), sure = before || (m[2] !== "held" && !missed && (it || isHold(rest)));
    if (!sure && (/^\s+(?:to|ahead)(?!\p{L})/u.test(rest) || (hold && new RegExp(`^${GRIP}`, "u").test(rest)) || (lang === "en" && / off/.test(m[2]) && !hold))) continue;
    out.push({ way: not ? "go" : "stop", sure, not, bare: false, missed, at }); blank(at);
  }
  for (const m of [...s.matchAll(new RegExp(`${l}(${x.not}${gap})?(?:${h.miss})(?=${h.dose || ""}${r})`, "gu"))]) { const at: Stop["at"] = [m.index!, m.index! + m[0].length]; out.push({ way: m[1] ? "go" : "stop", sure: false, not: !!m[1], bare: false, missed: !m[1], at }); blank(at); }
  pull(x.sure, "stop", true); pull(x.go, "go", false); pull(x.soft, "stop", false); if (x.bare) pull(x.bare, "stop", false, true);
  return out.sort((a, b) => a.at[0] - b.at[0]);
}
/** How many plain "do not take" there are, apart from the stops. */
export const clear = (text: string, lang: Checked, found: Stop[]): number => {
  let s = text; for (const f of found) if (f.not) s = s.slice(0, f.at[0]) + "\u0001".repeat(f.at[1] - f.at[0]) + s.slice(f.at[1]);
  const x = lang === "zh" ? ["", ""] : [L, R];
  return [...s.matchAll(new RegExp(`${x[0]}(?:${RULES[lang].clear})${x[1]}`, "gu"))].length;
};
