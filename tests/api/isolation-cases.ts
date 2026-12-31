import { pdf, type Person, upload } from "./helpers";

const sheet = async (p: Person) => (await p.ok("POST", "/api/sheets", { text: "SECRET-A\nDo not eat for 8 hours." })).id as string;
const spanish = async (p: Person) => (await p.ok("POST", `/api/sheets/${await sheet(p)}/languages`, { lang: "es" })).id as string;
const version = (rest: string, change?: unknown) => ({ make: async (p: Person) => `/api/versions/${await spanish(p)}${rest}`, change });
/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/sheets/[id]": { make: async (p) => `/api/sheets/${await sheet(p)}`, change: { text: "Stolen\nEat now." } },
  "/api/sheets/[id]/languages": { make: async (p) => `/api/sheets/${await sheet(p)}/languages`, change: { lang: "pt" } },
  "/api/versions/[id]": version("", { lines: {} , machine: true }),
  "/api/versions/[id]/tick": version("/tick", { line: "x", pair: "x", on: true }),
  "/api/versions/[id]/reason": version("/reason", { line: "x", pair: "x", why: "long enough reason" }),
  "/api/versions/[id]/sign": version("/sign", { role: "translator", print: "x" }),
  "/api/versions/[id]/pull": version("/pull", { why: "a good reason" }),
  "/api/versions/[id]/audio": version("/audio"),
  "/api/versions/[id]/csv": version("/csv"),
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/shared/[token]", "/api/contact"];
