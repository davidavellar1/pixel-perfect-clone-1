/**
 * Lock-in and switching: where a project sits between compulsory connection and free choice.
 * One named rule over four inputs. Three come from the country library, one from the developer.
 * A missing or unreadable input gives no position at all. Never a guess, and never a verdict.
 */
export type LockInPosition = "compulsory" | "quasi_compulsory" | "free_choice";

export const LOCK_IN_SCALE: { key: LockInPosition; label: string; description: string }[] = [
  { key: "compulsory", label: "Compulsory connection", description: "Users have no alternative supply. A monopoly situation." },
  { key: "quasi_compulsory", label: "Quasi-compulsory", description: "Alternatives exist but are unattractive or uneconomic." },
  { key: "free_choice", label: "Free choice", description: "Users can switch to a competing supply at acceptable cost." },
];

export const LOCK_IN_INPUTS = {
  connectionObligation: "Connection obligation",
  thirdPartyAccess: "Third-party access",
  priceOversight: "Price oversight",
  paymentModel: "Payment model",
} as const;
export type LockInInputKey = keyof typeof LOCK_IN_INPUTS;

/** The only wordings the rule reads. Anything else is reported as unreadable, not interpreted. */
const VOCABULARY: Record<LockInInputKey, Record<string, string>> = {
  connectionObligation: { mandatory: "mandatory", compulsory: "mandatory", conditional: "conditional", zoned: "conditional", none: "none", voluntary: "none" },
  thirdPartyAccess: { yes: "open", open: "open", no: "closed", closed: "closed" },
  priceOversight: { regulated: "regulated", "ex post": "ex_post", ex_post: "ex_post", none: "none", unregulated: "none" },
  paymentModel: { availability: "availability", user_driven: "user_driven", direct_user: "direct_user" },
};

/** The rule in words, shown on the record beside the scale. */
export const LOCK_IN_RULE =
  "Rule: compulsory connection when the connection obligation is mandatory and there is no third-party access. Free choice when there is no connection obligation, third-party access is open and users pay by consumption or directly. Every other combination is quasi-compulsory. Price oversight must be recorded for a position to be shown, but it does not move it.";

export type LockInResult = { position: LockInPosition | null; missing: LockInInputKey[]; unreadable: LockInInputKey[] };

export function lockInPosition(input: Record<LockInInputKey, string | null | undefined>): LockInResult {
  const keys = Object.keys(LOCK_IN_INPUTS) as LockInInputKey[];
  const read = {} as Record<LockInInputKey, string | undefined>;
  const missing: LockInInputKey[] = []; const unreadable: LockInInputKey[] = [];
  for (const key of keys) {
    const raw = input[key]?.trim().toLowerCase() ?? "";
    if (!raw) { missing.push(key); continue; }
    const value = VOCABULARY[key][raw];
    if (value === undefined) unreadable.push(key); else read[key] = value;
  }
  if (missing.length || unreadable.length) return { position: null, missing, unreadable };
  if (read.connectionObligation === "mandatory" && read.thirdPartyAccess === "closed") return { position: "compulsory", missing, unreadable };
  if (read.connectionObligation === "none" && read.thirdPartyAccess === "open" && read.paymentModel !== "availability") return { position: "free_choice", missing, unreadable };
  return { position: "quasi_compulsory", missing, unreadable };
}

/** One sentence naming what stops a position being shown, or null when the project is placed. */
export function lockInGap(result: LockInResult): string | null {
  if (result.position) return null;
  const names = (keys: LockInInputKey[]) => keys.map((key) => LOCK_IN_INPUTS[key].toLowerCase()).join(", ");
  return ["No position is shown.", result.missing.length ? `Missing: ${names(result.missing)}.` : "", result.unreadable.length ? `Recorded in wording the rule does not read: ${names(result.unreadable)}.` : ""].filter(Boolean).join(" ");
}
