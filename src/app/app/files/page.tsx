import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { fileInUse, listFiles } from "@/server/files";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Recordings" };
export default async function Page() {
  const ws = await pageWorkspace(), files = listFiles(ws.id).map((f) => ({ ...f, used: fileInUse(ws.id, f.id) }));
  return (
    <>
      <p className="back"><Link href="/app/settings">Workspace</Link></p>
      <h1>Recordings</h1>
      <p>Every recording that takes up room in your plan. One that a sheet or an approved version holds stays, because it is part of the record.</p>
      {!files.length && <p>No recordings yet. You add one on the page of a language.</p>}
      <ul className="log plain">{files.map((f) => <li key={f.id}><a href={`/api/files/${f.id}`}>{f.name}</a> {f.used ? <small>In use</small> : <Do path={`/api/files/${f.id}`} method="DELETE" confirm={`Delete ${f.name}?`}>Delete</Do>}</li>)}</ul>
    </>
  );
}
