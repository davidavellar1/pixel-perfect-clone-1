import { absenceCopy, resolveProjectField } from "./projectAbsence";

/** Question keys as recorded: the wizard field for the reserve account, the base case row for cover. */
export const DSRA_KEY = "stage.dsra_months";
export const MIN_DSCR_KEY = "project_case.base.min_dscr";

export type LiquidityValue = { label: string; text: string; absent: boolean };

/**
 * The two liquidity values of a project record and nothing else. A missing value takes the
 * shared typed absence: not asked when the question sits outside the asked fields for the
 * stage, not provided only when it was asked and left blank. Never a dash and never a zero.
 */
export function liquidityValues(input: {
  stage: string;
  askedFields?: readonly string[] | null;
  baseMinDscr: number | null | undefined;
  dsraMonths: number | null | undefined;
}): LiquidityValue[] {
  const row = (label: string, key: string, value: number | null | undefined, show: (v: number) => string): LiquidityValue => {
    const resolved = resolveProjectField(key, input.stage, value, input.askedFields);
    return resolved.kind === "value"
      ? { label, text: show(resolved.value), absent: false }
      : { label, text: absenceCopy(resolved, input.stage), absent: true };
  };
  return [
    row("Minimum DSCR (base case)", MIN_DSCR_KEY, input.baseMinDscr, (v) => `${v}x`),
    row("Reserve account", DSRA_KEY, input.dsraMonths, (v) => `${v} ${v === 1 ? "month" : "months"} of debt service`),
  ];
}
