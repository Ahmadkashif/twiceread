import type { Metadata } from "next";
import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";
import { timeOf } from "@/server/zone";

export const metadata: Metadata = { title: "History" };
const words: Record<string, string> = { "workspace.zone": "changed the time zone", "sheet.added": "added a sheet", "english.changed": "changed the English", "sheet.retired": "took a sheet out of use", "sheet.brought back": "brought a sheet back", "sheet.deleted": "deleted a sheet", "language.added": "added a language", "language.removed": "removed a language", "translation.changed": "changed a translation", "difference.explained": "explained a difference", "explanation.removed": "took back an explanation", "recording.added": "added a recording", "recording.removed": "removed a recording", "phone.changed": "changed the clinic's phone number", "signer.saved": "changed who signs", "link.made": "made a link", "link.renewed": "replaced a link", "link.stopped": "switched off a link", "file.added": "added a file", "file.deleted": "deleted a file", "member.invited": "invited", "member.joined": "joined", "member.left": "removed", "member.role": "changed the role of", "workspace.created": "created the workspace", "workspace.renamed": "renamed the workspace", "workspace.exported": "exported everything" };
export default async function Page() {
  const ws = await pageWorkspace(), rows = history(ws.id, { count: 200 });
  return (
    <>
      <h1>History</h1>
      <p>The last 200 changes, newest first, in your clinic's time zone. The full record, with the words before and after, is in the export.</p>
      {!rows.length && <p>Nothing has changed yet.</p>}
      <ul className="log plain">{rows.map((h) => <li key={h.id}><time dateTime={h.at}>{timeOf(ws, h.at)}</time> {h.user_name} {words[h.action] ?? h.action.replace(".", " ")}{h.subject && `: ${h.subject}`}</li>)}</ul>
    </>
  );
}
