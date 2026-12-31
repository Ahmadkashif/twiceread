"use client";
import { useState } from "react";
import { send } from "./send";
export function EnglishSign({ id, print, live, clinician }: { id: string; print: string; live: boolean; clinician: boolean }) {
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  if (live) return null;
  if (!clinician) return <p>Someone listed as a clinician signs the English first. The translations are checked against it.</p>;
  return <><p>Read it to the end. Your name goes under these exact words, and the translations are checked against them.</p><p><button type="button" disabled={busy} onClick={async () => { setBusy(true); setError(""); try { await send(`/api/versions/${id}/sign`, { role: "clinician", print }); window.location.reload(); } catch (e) { setError((e as Error).message); setBusy(false); } }}>Sign the English</button></p><p role="alert" className="error">{error}</p></>;
}
