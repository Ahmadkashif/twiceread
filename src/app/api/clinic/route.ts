import { z } from "zod";
import { clinicOf, saveClinic } from "@/product/desk";
import { api } from "@/server/api";

const Clinic = z.object({ phone: z.string().trim().min(7, "Write the phone number patients should call.").max(40).regex(/^[\d\s()+.\-x/ext]+$/i, "Write only the phone number.").optional(), samePerson: z.boolean().optional() });
export const GET = api(({ ws }) => { const c = clinicOf(ws); return { phone: c.phone, samePerson: !!c.same_person }; });
export const PATCH = api(async ({ ws, body }) => {
  const { phone, samePerson } = await body(Clinic), old = clinicOf(ws);
  const now = saveClinic(ws, { ...(phone === undefined ? {} : { phone }), ...(samePerson === undefined ? {} : { same_person: Number(samePerson) }) });
  if (phone !== undefined && phone !== old.phone) ws.record("phone.changed", null, old.phone, phone);
  if (samePerson !== undefined && Number(samePerson) !== old.same_person) ws.record(samePerson ? "one person may sign both" : "two people must sign");
  return { phone: now.phone, samePerson: !!now.same_person };
}, { owner: true });
