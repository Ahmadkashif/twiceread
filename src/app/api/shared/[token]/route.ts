import { sound } from "@/product/audio";
import { forPatients, type SheetRow } from "@/product/desk";
import { visitor } from "@/server/api";
import { notFound } from "@/server/errors";
import { readFile } from "@/server/files";
import { scoped } from "@/server/scoped";

/** The recording of an approved version, for someone with the link. ?l= names the language. */
export const GET = visitor<SheetRow>("sheet", ({ visit, req }) => {
  const now = forPatients({ id: visit.workspaceId, data: scoped(visit.workspaceId) }, visit.row).find((p) => p.lang === new URL(req.url).searchParams.get("l"))?.edition;
  if (!now?.content.audio) throw notFound("That recording");
  const f = readFile(visit.workspaceId, now.content.audio); return sound(req, f.data, f.type);
});
