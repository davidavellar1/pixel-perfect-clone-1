import { absenceCopy, resolveProjectField } from "./projectAbsence";
import { PAYMENT_MODEL_OPTIONS } from "./submission/stageSchema";

/** Question keys as the wizard records them in the asked-field list. */
export const PAYMENT_MODEL_KEY = "stage.payment_model";
export const MEAN_AGE_KEY = "stage.network_mean_age_years";
export const PIPE_TYPE_KEY = "stage.predominant_pipe_type";
export const CONDITION_SURVEY_KEY = "stage.condition_survey";

/** What each payment model means for who carries demand risk. A description, never an assessment. */
export const PAYMENT_MODEL_RISK: Record<string, string> = {
  availability: "A counterparty pays for capacity being available, so demand risk sits with that counterparty.",
  user_driven: "Payment follows measured consumption, so demand risk sits with the operator.",
  direct_user: "End customers pay the operator directly, so demand risk sits with the operator across its customer base.",
};

export type RecordValue = { label: string; text: string; absent: boolean };

/** The payment model row: its label and risk-allocation line, or the shared typed absence. */
export function paymentModelValue(input: { stage: string; askedFields?: readonly string[] | null; value: string | null | undefined }): RecordValue & { explanation: string | null } {
  const resolved = resolveProjectField(PAYMENT_MODEL_KEY, input.stage, input.value, input.askedFields);
  if (resolved.kind === "absence") return { label: "Payment model", text: absenceCopy(resolved, input.stage), absent: true, explanation: null };
  const label = PAYMENT_MODEL_OPTIONS.find(([value]) => value === resolved.value)?.[1];
  return { label: "Payment model", text: label ?? resolved.value, absent: false, explanation: PAYMENT_MODEL_RISK[resolved.value] ?? null };
}

/**
 * Asset and pipe condition. A greenfield project has no existing network, so all three resolve
 * to not applicable whatever was recorded. Any other project takes the shared typed absence:
 * not provided only when the question was asked and left blank.
 */
export function assetConditionValues(input: {
  projectType: string | null | undefined;
  stage: string;
  askedFields?: readonly string[] | null;
  meanAgeYears: number | null | undefined;
  pipeType: string | null | undefined;
  conditionSurvey: string | null | undefined;
}): { age: RecordValue & { years: number | null }; rows: RecordValue[] } {
  const greenfield = input.projectType === "greenfield";
  const row = <T extends string | number>(label: string, key: string, value: T | null | undefined, show: (v: T) => string): RecordValue & { raw: T | null } => {
    if (greenfield) return { label, text: absenceCopy({ kind: "absence", reason: "not_applicable" }, input.stage), absent: true, raw: null };
    const resolved = resolveProjectField(key, input.stage, value, input.askedFields);
    return resolved.kind === "value"
      ? { label, text: show(resolved.value), absent: false, raw: resolved.value }
      : { label, text: absenceCopy(resolved, input.stage), absent: true, raw: null };
  };
  const { raw, ...age } = row("Weighted mean age of the network", MEAN_AGE_KEY, input.meanAgeYears, (v) => `${v} ${v === 1 ? "year" : "years"}`);
  const text = (label: string, key: string, value: string | null | undefined) => {
    const { raw: _raw, ...rest } = row(label, key, value?.trim() || null, (v) => v);
    return rest;
  };
  return {
    age: { ...age, years: raw },
    rows: [text("Predominant pipe type", PIPE_TYPE_KEY, input.pipeType), text("Condition survey", CONDITION_SURVEY_KEY, input.conditionSurvey)],
  };
}

/** Reference replacement range for pre-insulated steel pipe, in years. A range, not a target. */
export const REPLACEMENT_BAND = { from: 30, to: 50 } as const;

/** Positions on the age axis, as percentages of an axis that always contains the band and the project's age. */
export function ageAxis(years: number) {
  const max = Math.max(60, Math.ceil((years + 5) / 10) * 10);
  const pct = (v: number) => (v / max) * 100;
  return { max, bandStart: pct(REPLACEMENT_BAND.from), bandEnd: pct(REPLACEMENT_BAND.to), marker: pct(years) };
}
