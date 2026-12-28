import { it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ageAxis, assetConditionValues, paymentModelValue } from "./assetCondition";
import { documentSchema, emptyDocument, fieldsForDocument, type Stage } from "./submission/stageSchema";
import { stageChecklist } from "./projectAbsence";

const PIPE_KEYS = ["network_mean_age_years", "predominant_pipe_type", "condition_survey"];
const ASKED = PIPE_KEYS.map((key) => `stage.${key}`);
const condition = (projectType: string, askedFields: string[] | null, values: { age?: number | null; pipe?: string | null; survey?: string | null } = {}) => {
  const { age, rows } = assetConditionValues({ projectType, stage: "development", askedFields, meanAgeYears: values.age ?? null, pipeType: values.pipe ?? null, conditionSurvey: values.survey ?? null });
  return [age, ...rows];
};
const shown = (stage: Stage, projectType: string) => fieldsForDocument({ ...emptyDocument(), stage, answers: { projectType } }).map((f) => f.key);

it("a greenfield project resolves all three condition fields to not applicable", () => {
  for (const asked of [null, ASKED, ["stage.capex"]]) {
    assert.deepEqual(condition("greenfield", asked).map((v) => v.text), Array(3).fill("Not applicable to this project"));
  }
  // A stale stored value never shows on a greenfield project.
  assert.deepEqual(condition("greenfield", ASKED, { age: 40, pipe: "Steel", survey: "CCTV" }).map((v) => v.absent), [true, true, true]);
  assert.equal(PIPE_KEYS.some((key) => shown("development", "greenfield").includes(key)), false);
});
it("a non-greenfield project left blank resolves to not provided, and to not asked only when the question was never put", () => {
  assert.deepEqual(condition("brownfield", ASKED).map((v) => v.text), Array(3).fill("Not provided"));
  assert.deepEqual(condition("modernisation", null).map((v) => v.text), Array(3).fill("Not provided"));
  assert.deepEqual(condition("brownfield", ["stage.capex"]).map((v) => v.text), Array(3).fill("Not asked at development stage"));
  assert.equal(PIPE_KEYS.every((key) => shown("concept", "brownfield").includes(key)), true);
  const values = condition("brownfield", ASKED, { age: 34, pipe: "Pre-insulated steel", survey: "Thermography, 2025, independent engineer" });
  assert.deepEqual(values.map((v) => v.text), ["34 years", "Pre-insulated steel", "Thermography, 2025, independent engineer"]);
});
it("the three condition fields are optional and the age is a whole number", () => {
  const issues = (answers: Record<string, string>) => documentSchema.safeParse({ ...emptyDocument(), stage: "concept", answers: { projectType: "brownfield", ...answers } }).error?.issues.filter((i) => PIPE_KEYS.includes(String(i.path[1]))) ?? [];
  assert.equal(issues({}).length, 0);
  assert.equal(issues({ network_mean_age_years: "34" }).length, 0);
  assert.equal(issues({ network_mean_age_years: "34.5" }).length, 1);
});
it("payment model is required from feasibility onward and not asked at concept", () => {
  const field = (stage: Stage) => fieldsForDocument({ ...emptyDocument(), stage }).find((f) => f.key === "payment_model");
  assert.deepEqual((["concept", "feasibility", "development", "construction", "operational"] as Stage[]).map((s) => field(s)?.required ?? null), [null, true, true, true, true]);
  assert.deepEqual(field("feasibility")?.options?.map((o) => o[0]), ["availability", "user_driven", "direct_user"]);
  assert.deepEqual(field("feasibility")?.options?.map((o) => o[1]), ["Availability", "User-driven", "Direct-user"]);
  assert.equal(stageChecklist("concept").includes("stage.payment_model"), false);
  assert.equal(paymentModelValue({ stage: "concept", askedFields: null, value: null }).text, "Not asked at concept stage");
  assert.equal(paymentModelValue({ stage: "feasibility", askedFields: null, value: null }).text, "Not provided");
  const stated = paymentModelValue({ stage: "feasibility", askedFields: null, value: "user_driven" });
  assert.equal(stated.text, "User-driven");
  assert.match(stated.explanation ?? "", /measured consumption/);
});
it("a stage that never asked keeps the stored value, and a developer who was asked can clear it", () => {
  const sql = readFileSync(new URL("../../drizzle/migrations/0062_payment_model_and_pipe_condition.sql", import.meta.url), "utf8");
  assert.match(sql, /payment_model=CASE WHEN a \? 'payment_model' THEN nullif\(a->>'payment_model',''\)::public\.payment_model ELSE payment_model END/);
  for (const key of PIPE_KEYS) assert.match(sql, new RegExp(`${key}=CASE WHEN a \\? '${key}' THEN nullif\\(a->>'${key}',''\\)(::smallint)? ELSE ${key} END`));
  assert.match(sql, /ENUM \('availability','user_driven','direct_user'\)/);
  // The write as the function runs it: key presence decides, never emptiness.
  const write = (stored: string | null, answers: Record<string, string>, key: string) => (key in answers ? answers[key]?.trim() || null : stored);
  const concept = { title: "A", projectType: "brownfield" };
  assert.equal(shown("concept", "brownfield").includes("payment_model"), false);
  assert.equal(write("availability", concept, "payment_model"), "availability");
  assert.equal(write("availability", { payment_model: "direct_user" }, "payment_model"), "direct_user");
  assert.equal(write("34", { network_mean_age_years: "" }, "network_mean_age_years"), null);
  assert.equal(write("Steel", { predominant_pipe_type: "" }, "predominant_pipe_type"), null);
  assert.equal(write("Steel", {}, "predominant_pipe_type"), "Steel");
});
it("the age axis always contains the reference range and the project's own age", () => {
  assert.deepEqual(ageAxis(34), { max: 60, bandStart: 50, bandEnd: (50 / 60) * 100, marker: (34 / 60) * 100 });
  assert.equal(ageAxis(72).max, 80);
  assert.ok(ageAxis(72).marker < 100);
});
