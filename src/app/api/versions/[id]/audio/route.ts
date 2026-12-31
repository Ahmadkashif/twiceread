import { AUDIO, sound } from "@/product/audio";
import { getVersion, setAudio, viewFor } from "@/product/desk";
import { api, form } from "@/server/api";
import { notFound, Oops } from "@/server/errors";
import { deleteFile, fileInUse, readFile, saveFile } from "@/server/files";

export const GET = api(({ ws, req, params }) => {
  const v = getVersion(ws, params.id!); if (!v.audio) throw notFound("That recording");
  const f = readFile(ws.id, v.audio); return sound(req, f.data, f.type);
});
/** A recording that was never part of an approved version goes when it is replaced. An approved one stays in the record. */
const tidy = (ws: string, old: string | null) => { if (old && !fileInUse(ws, old)) deleteFile(ws, old); };
export const POST = api(async ({ ws, req, params }) => {
  const v = getVersion(ws, params.id!), f = await form(req), file = f.get("file"), note = String(f.get("note") ?? "").trim().slice(0, 120);
  if (!(file instanceof File)) throw new Oops(400, "Record something or choose a file first.");
  if (note.length < 2) throw new Oops(400, "Say who is speaking. It is shown beside the recording.");
  const saved = await saveFile(ws.id, ws.userId, file, AUDIO), now = setAudio(ws, v.id, saved.id, note);
  tidy(ws.id, v.audio); return viewFor(ws, now);
});
export const DELETE = api(({ ws, params }) => { const v = getVersion(ws, params.id!); if (!v.audio) throw notFound("That recording"); const now = setAudio(ws, v.id, null, null); tidy(ws.id, v.audio); return viewFor(ws, now); });
