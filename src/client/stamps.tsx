import type { Signature } from "@/engine/state";
const long = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
/** The two signatures under one exact version, printed over each other like the logo. */
export function Stamps({ translator, clinician, english }: { translator: Signature | null; clinician: Signature | null; english?: boolean }) {
  const one = (role: "translator" | "clinician", s: Signature | null) => <div className="stamp" data-role={role} data-empty={s ? undefined : ""}><p>{role === "translator" ? "Translator" : "Clinician"}</p><strong>{s ? s.name : "Not signed yet"}</strong>{s && <p>{s.credential}. Signed {long(s.signed_on)}.{s.both_roles ? " The same person signed both." : ""}</p>}</div>;
  return <div className="stamps">{!english && one("translator", translator)}{one("clinician", clinician)}</div>;
}
