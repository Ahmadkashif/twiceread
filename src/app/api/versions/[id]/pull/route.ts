import { z } from "zod";
import { getVersion, withdraw } from "@/product/desk";
import { api } from "@/server/api";

/** Works even when a trial has ended: a wrong sheet must always be stoppable. */
export const POST = api(async ({ ws, params, body }) => { getVersion(ws, params.id!); withdraw(ws, params.id!, (await body(z.object({ why: z.string().max(500) }))).why); }, { always: true });
