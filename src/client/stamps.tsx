import type { Signature } from "@/engine/state";
const day = (at: string) => new Date(at).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
/** The two signatures under one exact version, printed over each other like the logo. */
export function Stamps({ translator, clinician, english }: { translator: Signature | null; clinician: Signature | null; english?: boolean }) {
  const one = (role: "translator" | "clinician", s: Signature | null) => <div className="stamp" data-role={role} data-empty={s ? undefined : ""}><p>{role === "translator" ? "Translator" : "Clinician"}</p><strong>{s ? s.name : "Not signed yet"}</strong>{s && <p>{s.credential}. Signed {day(s.created_at)}.{s.both_roles ? " The same person signed both." : ""}</p>}</div>;
  return <div className="stamps">{!english && one("translator", translator)}{one("clinician", clinician)}</div>;
}
