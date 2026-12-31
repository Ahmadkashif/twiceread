import { z } from "zod";
import { readersOf, saveReader } from "@/product/desk";
import { api } from "@/server/api";

const Reader = z.object({ userId: z.string().max(64), languages: z.array(z.string().max(8)).max(60), clinician: z.boolean(), credential: z.string().max(120) });
const show = (r: { user_id: string; languages: string; clinician: number; credential: string }) => ({ userId: r.user_id, languages: JSON.parse(r.languages) as string[], clinician: !!r.clinician, credential: r.credential });
export const GET = api(({ ws }) => ({ readers: readersOf(ws).map(show) }));
export const POST = api(async ({ ws, body }) => show(saveReader(ws, await body(Reader))), { owner: true });
