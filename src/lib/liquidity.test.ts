import { it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { liquidityValues } from "./liquidity";
import { documentSchema, emptyDocument, fieldsForDocument, type Stage } from "./submission/stageSchema";
import { parseDocument } from "./submission/serializer";
import { stageChecklist } from "./projectAbsence";

const reserve = (stage: string, dsraMonths: number | null, askedFields?: string[] | null) =>
  liquidityValues({ stage, askedFields: askedFields ?? null, baseMinDscr: null, dsraMonths })[1];

it("the reserve account is asked from development onward and absent before", () => {
  const asked = (stage: Stage) => fieldsForDocument({ ...emptyDocument(), stage }).some((f) => f.key === "dsra_months");
  assert.deepEqual((["concept", "feasibility", "development", "construction", "operational"] as Stage[]).map(asked), [false, false, true, true, true]);
  assert.equal(stageChecklist("development").includes("stage.dsra_months"), true);
  assert.equal(stageChecklist("concept").includes("stage.dsra_months"), false);
});
it("a missing reserve account is not asked at concept and not provided at development", () => {
  assert.equal(reserve("concept", null)?.text, "Not asked at concept stage");
  assert.equal(reserve("development", null)?.text, "Not provided");
  assert.equal(reserve("development", null, ["stage.capex"])?.text, "Not asked at development stage");
  assert.equal(reserve("development", null, ["stage.dsra_months"])?.text, "Not provided");
});
it("a recorded reserve account reads as months of debt service, and zero is a value", () => {
  assert.equal(reserve("development", 6)?.text, "6 months of debt service");
  assert.equal(reserve("development", 0)?.absent, false);
});
it("minimum DSCR is the base case figure or a typed absence, never a dash or a zero", () => {
  const cover = (v: number | null) => liquidityValues({ stage: "construction", askedFields: null, baseMinDscr: v, dsraMonths: null })[0];
  assert.equal(cover(1.45)?.text, "1.45x");
  assert.equal(cover(null)?.text, "Not asked at construction stage");
  assert.equal(liquidityValues({ stage: "construction", askedFields: ["project_case.base.min_dscr"], baseMinDscr: null, dsraMonths: null })[0]?.text, "Not provided");
});
it("the reserve account survives a save and a re-save of the stage document", () => {
  const saved = { ...emptyDocument(), stage: "development" as Stage, answers: { dsra_months: "6" } };
  const reloaded = parseDocument(JSON.parse(JSON.stringify(saved)));
  assert.equal(reloaded?.answers["dsra_months"], "6");
  const resaved = parseDocument(JSON.parse(JSON.stringify({ ...reloaded, answers: { ...reloaded?.answers, dsra_months: "9" } })));
  assert.equal(resaved?.answers["dsra_months"], "9");
  const issues = (value: string) => documentSchema.safeParse({ ...saved, answers: { dsra_months: value } }).error?.issues.filter((i) => i.path[1] === "dsra_months") ?? [];
  assert.equal(issues("6").length, 0);
  assert.equal(issues("").length, 0);
  assert.equal(issues("6.5").length, 1);
});
it("save_stage_listing writes the reserve account on insert and on re-save", () => {
  const sql = readFileSync(new URL("../../drizzle/migrations/0057_restore_dsra_months_in_stage_listing.sql", import.meta.url), "utf8");
  assert.match(sql, /financial_summary\(project_id,currency,capex,dsra_months\)/);
  assert.match(sql, /DO UPDATE SET capex=excluded\.capex,dsra_months=excluded\.dsra_months/);
});
