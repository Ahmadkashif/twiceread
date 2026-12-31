/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "Twiceread",
  /** Short, lower case. Used for cookies and file names. */
  slug: "twiceread",
  port: 5212,
  trialDays: 30,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 10, storageMb: 500, sheets: 10 } } as Plan,
  plans: [
    { id: "clinic", name: "Clinic", monthly: 59, currency: "USD", stripePriceEnv: "STRIPE_PRICE_CLINIC", limits: { members: 12, storageMb: 5000, sheets: 40 } },
    { id: "center", name: "Health center", monthly: 149, currency: "USD", stripePriceEnv: "STRIPE_PRICE_CENTER", limits: { members: 80, storageMb: 30000, sheets: 400 } },
  ] as Plan[],
  uploads: {
    maxMb: 20,
    /** Checked against the bytes of the file, not its name. */
    types: ["application/pdf", "image/png", "image/jpeg", "text/csv", "text/plain",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  },
};
