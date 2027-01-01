import { readFileSync } from "node:fs";
import { join } from "node:path";
import { db } from "../server/db.ts";
import { record } from "../server/audit.ts";
import type { Scoped } from "../server/scoped.ts";
import { saveFile } from "../server/files.ts";
import { makeShare } from "../server/share.ts";
import type { Workspace } from "../server/workspace.ts";
import { dayOf } from "../server/zone.ts";
import { AUDIO } from "./audio.ts";
import { addLanguage, addSheet, editSheet, getSheet, getVersion, linesOf, type Person, saveClinic, setAudio, sign, tick, versionsOf, viewOf, writeLines } from "./desk.ts";

/** The clinic, the people and the sheets are made up by us. The translations were written by us too, and no native speaker has read them. */
const STITCHES = `Caring for your stitches
We closed your cut with stitches today.
# At home
- Keep the bandage dry for 24 hours.
- After 24 hours, wash the cut gently with soap and water once a day.
- Do not take a bath or swim until the stitches are out.
- Do not put alcohol or peroxide on the cut.
- Take 1 pain tablet every 6 hours if it hurts.
- Do not take more than 4 tablets in 24 hours.
# Call us right away if
- The cut is red, hot or swollen.
- You see pus.
- You have a fever over 100.4 °F (38 °C).
# Next visit
Come back in 10 days to have the stitches taken out.`;
const STITCHES_ES = ["Cómo cuidar sus puntos", "Hoy le cerramos la herida con puntos.", "En casa", "Mantenga la venda seca durante 24 horas.", "Después de 24 horas, lave la herida con cuidado con agua y jabón una vez al día.", "No se bañe en la tina ni nade hasta que le quiten los puntos.", "No se ponga alcohol ni agua oxigenada en la herida.", "Tome 1 tableta para el dolor cada 6 horas si le duele.", "No tome más de 4 tabletas en 24 horas.", "Llámenos de inmediato si", "La herida está roja, caliente o hinchada.", "Ve pus.", "Tiene fiebre de más de 100.4 °F (38 °C).", "Próxima visita", "Vuelva en 10 días para que le quiten los puntos."];
const STITCHES_PT = ["Como cuidar dos seus pontos", "Hoje fechamos o seu corte com pontos.", "Em casa", "Mantenha o curativo seco por 24 horas.", "Depois de 24 horas, lave o corte com cuidado com água e sabão uma vez por dia.", "Não tome banho de banheira nem nade até tirar os pontos.", "Não passe álcool nem água oxigenada no corte.", "Tome 1 comprimido para dor a cada 6 horas se doer.", "Não tome mais de 4 comprimidos em 24 horas.", "Ligue para nós imediatamente se", "O corte estiver vermelho, quente ou inchado.", "Você vir pus.", "Você tiver febre acima de 100.4 °F (38 °C).", "Próxima consulta", "Volte em 10 dias para tirar os pontos."];
/** Two lines are wrong on purpose: the bath line lost its "do not", and 4 tablets became 6. */
const STITCHES_ZH = ["缝线护理", "今天我们用缝线缝合了您的伤口。", "在家", "保持绷带干燥24小时。", "24小时后，每天用肥皂和水轻轻清洗伤口1次。", "拆线之前可以泡澡或游泳。", "不要在伤口上涂酒精或双氧水。", "如果疼，每6小时吃1片止痛药。", "24小时内不要吃超过6片。", "如有以下情况，请立即给我们打电话", "伤口发红、发热或肿胀。", "您看到脓。", "您发烧超过100.4 °F（38 °C）。", "下次就诊", "请在10天后回来拆线。"];

const PILLS = `Taking your antibiotic
You have an infection. This medicine helps your body fight it.
# How to take it
- Take 1 capsule 2 times a day for 10 days.
- Take it with food.
- Finish all the capsules, even if you feel better.
- Do not share this medicine with anyone.
# Call us right away if
- You have a rash or trouble breathing.
- You throw up the medicine.`;
const PILLS_ES = ["Cómo tomar su antibiótico", "Usted tiene una infección.", "Esta medicina ayuda a su cuerpo a combatirla.", "Cómo tomarla", "Tome 1 cápsula 2 veces al día durante 10 días.", "Tómela con comida.", "Termine todas las cápsulas, aunque se sienta mejor.", "No comparta esta medicina con nadie.", "Llámenos de inmediato si", "Tiene sarpullido o le cuesta respirar.", "Vomita la medicina."];

const BLOOD = `Getting ready for your blood test
# The night before
- Do not eat for 8 hours before the test.
- You can drink water.
- Do not drink coffee, juice or soda.
# In the morning
- Take your usual medicines unless we told you not to.
- Bring a list of your medicines.
Call us if you can't come.`;
const BLOOD_ES = ["Cómo prepararse para su análisis de sangre", "La noche anterior", "No coma durante 8 horas antes del análisis.", "Puede tomar agua.", "No tome café, jugo ni refresco.", "En la mañana", "Tome sus medicinas de siempre, a menos que le hayamos dicho que no.", "Traiga una lista de sus medicinas.", "Llámenos si no puede venir."];

const BURN = `Caring for a burn
# At home
- Keep the bandage dry for 24 hours.
- Do not put ice, butter or toothpaste on the burn.
- Do not break the blisters.
- Take 1 pain tablet every 6 hours if it hurts.
- Do not take more than 4 tablets in 24 hours.
# Call us right away if
- You see pus.
- You have a fever over 100.4 °F (38 °C).
# Next visit
Come back in 3 days to have the bandage changed.`;
const INHALER = `Using your inhaler
# Before each puff
- Shake the inhaler 5 times.
- Breathe all the way out.
# The puff
- Close your lips around the mouthpiece and press down 1 time while you take a slow, deep breath in through your mouth.
- Hold your breath for 10 seconds.
- Wait 1 minute before the second puff.
- Do not use it more than 4 times a day.
Call 911 if you can't catch your breath.`;

export async function seedSample({ id, data }: { id: string; data: Scoped }) {
  const visitor = (db().prepare("select userId from member where organizationId = ? order by createdAt").get(id) as { userId: string }).userId;
  const person = (userId: string, userName: string): Person => ({ id, data, userId, userName, sample: true, record: (...a) => record({ workspaceId: id, userId: null, userName }, ...a) });
  const rosa = person("sample-rosa", "Rosa Medina"), paulo = person("sample-paulo", "Paulo Reis"), owens = person("sample-owens", "Dr. Lena Owens"), june = person("sample-june", "June Abbott");
  const last = (table: string) => (db().prepare(`select coalesce(max(rowid), 0) n from "${table}"`).get() as { n: number }).n;
  /** Runs one step as if it had happened `back` days ago. */
  const on = <T>(back: number, time: string, run: () => T): T => {
    const tables = ["audit", "sheet", "version", "signature", "edition", "phrase", "share"], from = tables.map(last), at = `${new Date(Date.now() - back * 86400_000).toISOString().slice(0, 10)}T${time}:00.000Z`, day = dayOf({ id }, at), out = run();
    // A sentence that is approved again moves to the later day.
    db().prepare("update phrase set created_at = ?, approved_on = ? where workspace_id = ? and created_at > ?").run(at, day, id, new Date(Date.now() - 60_000).toISOString());
    tables.forEach((t, i) => db().prepare(`update "${t}" set ${t === "audit" ? "at" : "created_at"} = ? where workspace_id = ? and rowid > ?`).run(at, id, from[i]));
    db().prepare("update edition set content = json_set(content, '$.signed[#-1].at', ?, '$.signed[#-1].on', ?), approved_on = ? where workspace_id = ? and rowid > ?").run(at, day, day, id, from[4]);
    db().prepare("update signature set signed_on = ? where workspace_id = ? and rowid > ?").run(day, id, from[3]);
    return out;
  };
  const find = (sheet: string, lang: string) => versionsOf(rosa, sheet).find((v) => v.lang === lang)!.id;
  const fill = (p: Person, sheet: string, lang: string, words: string[]) => { const v = addLanguage(p, sheet, lang), lines = linesOf(getSheet(p, sheet)); writeLines(p, v.id, Object.fromEntries(lines.map((l, i) => [l.id, words[i]!]))); return v.id; };
  const print = (v: string) => viewOf(rosa, getVersion(rosa, v)).print;
  const readAll = (p: Person, v: string) => { for (const r of viewOf(p, getVersion(p, v)).rows) tick(p, v, r.id, r.pair, true); };
  const both = (p: Person, v: string) => { readAll(p, v); sign(p, v, "translator", print(v)); };

  const voice = await saveFile(id, null, { name: "sample-voice-es.mp3", bytes: readFileSync(join(/* turbopackIgnore: true */ process.cwd(), "public", "sample-voice-es.mp3")) }, AUDIO);

  db().transaction(() => {
    db().prepare("update audit set at = ? where workspace_id = ?").run(`${new Date(Date.now() - 41 * 86400_000).toISOString().slice(0, 10)}T14:00:00.000Z`, id);
    saveClinic(rosa, { phone: "555-0142", same_person: 1 });
    data.insert("reader", { user_id: visitor, name: "Sample visitor", languages: '["es","pt","zh","ht"]', clinician: 1, credential: "Trying the sample" });
    data.insert("reader", { user_id: rosa.userId, name: rosa.userName, languages: '["es"]', clinician: 0, credential: "Certified medical interpreter, Spanish" });
    data.insert("reader", { user_id: paulo.userId, name: paulo.userName, languages: '["pt"]', clinician: 0, credential: "Medical translator, Portuguese" });
    data.insert("reader", { user_id: owens.userId, name: owens.userName, languages: "[]", clinician: 1, credential: "Family physician" });

    const stitches = on(40, "15:10", () => addSheet(june, STITCHES).id);
    on(39, "17:30", () => sign(owens, find(stitches, "en"), "clinician", print(find(stitches, "en"))));
    const es = on(36, "16:05", () => fill(rosa, stitches, "es", STITCHES_ES));
    on(36, "16:20", () => setAudio(rosa, es, voice.id, "A computer voice, only for this sample. In a real clinic a person reads it."));
    on(36, "16:40", () => both(rosa, es)); on(35, "13:20", () => sign(owens, es, "clinician", print(es)));
    on(35, "13:30", () => makeShare({ ...june, userId: visitor } as unknown as Workspace, "sheet", stitches, { days: 730 }));

    const pills = on(30, "18:15", () => addSheet(june, PILLS).id);
    on(29, "14:00", () => sign(owens, find(pills, "en"), "clinician", print(find(pills, "en"))));
    const pillsEs = on(28, "19:10", () => fill(rosa, pills, "es", PILLS_ES));
    on(28, "19:35", () => both(rosa, pillsEs)); on(27, "15:45", () => sign(owens, pillsEs, "clinician", print(pillsEs)));

    const blood = on(21, "15:00", () => addSheet(june, BLOOD).id);
    on(21, "20:20", () => sign(owens, find(blood, "en"), "clinician", print(find(blood, "en"))));
    const bloodEs = on(20, "16:00", () => fill(rosa, blood, "es", BLOOD_ES));
    on(20, "16:25", () => both(rosa, bloodEs)); on(19, "14:10", () => sign(owens, bloodEs, "clinician", print(bloodEs)));
    on(18, "14:30", () => addLanguage(june, blood, "ht"));

    const pt = on(9, "18:00", () => fill(paulo, stitches, "pt", STITCHES_PT)); on(9, "18:30", () => both(paulo, pt));
    // The dose changed, so the English and the Spanish both lost their approval. The English has a new one.
    on(6, "15:15", () => editSheet(owens, pills, PILLS.replace("2 times a day for 10 days", "3 times a day for 7 days")));
    on(6, "15:20", () => sign(owens, find(pills, "en"), "clinician", print(find(pills, "en"))));
    on(3, "17:00", () => fill(june, stitches, "zh", STITCHES_ZH));
    const burn = on(2, "16:00", () => addSheet(june, BURN).id);
    on(2, "19:00", () => sign(owens, find(burn, "en"), "clinician", print(find(burn, "en"))));
    on(2, "19:05", () => addLanguage(june, burn, "es"));
    on(1, "20:00", () => addSheet(june, INHALER));
  })();
}
