import { db } from "../server/db.ts";

/** How to count each limit of your own in product.config.ts. "members" and "storageMb" are counted by the kit. */
export const counters: Record<string, (workspaceId: string) => number> = {
  sheets: (id) => (db().prepare("select count(*) n from sheet where workspace_id = ? and archived_at is null").get(id) as { n: number }).n,
};
