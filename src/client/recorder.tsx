"use client";
import { useEffect, useRef, useState } from "react";
import { Field, Form } from "./form";
import { send } from "./send";

/** Records in the browser or takes a file. A person's voice, in any language. */
export function Recorder({ path, me, has }: { path: string; me: string; has: boolean }) {
  const [clip, setClip] = useState<{ file: File; url: string } | null>(null), [on, setOn] = useState(false), [error, setError] = useState(""), rec = useRef<MediaRecorder | null>(null);
  useEffect(() => () => { rec.current?.stream.getTracks().forEach((t) => t.stop()); }, []);
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url); }, [clip]);
  const take = (file: File) => setClip({ file, url: URL.createObjectURL(file) });
  const start = async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), parts: Blob[] = [], r = new MediaRecorder(stream, { audioBitsPerSecond: 48000 });
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); const type = r.mimeType.split(";")[0]!; take(new File(parts, type.includes("mp4") ? "recording.m4a" : type.includes("ogg") ? "recording.ogg" : "recording.webm", { type })); setOn(false); };
      rec.current = r; r.start(1000); setOn(true); setClip(null);
    } catch { setError("The browser didn't let us use the microphone. Allow it in the address bar, or choose a file."); }
  };
  return (
    <div>
      <p className="row">{on ? <button type="button" onClick={() => rec.current?.stop()}>Stop recording</button> : <button type="button" className="quiet" onClick={() => void start()}>{has || clip ? "Record it again" : "Record it now"}</button>}{on && <span role="status">Recording. Read every line aloud.</span>}</p>
      <p className="error" role="alert">{error}</p>
      <p data-part="field"><label htmlFor="sound">Or choose a sound file</label><input id="sound" type="file" accept="audio/*,.m4a,.mp3,.wav,.ogg,.webm" onChange={(e) => { const f = e.target.files?.[0]; if (f) take(f); }} /></p>
      {clip && <><p>Listen before you save it.</p><audio controls src={clip.url} /><Form button="Save this recording" action={async (v) => { const f = new FormData(); f.set("file", clip.file); f.set("note", v.note!); await send(path, f); window.location.reload(); }}><Field label="Who is speaking" name="note" defaultValue={me} maxLength={120} hint="Patients see this beside the recording." /></Form></>}
    </div>
  );
}
