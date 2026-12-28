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
  assert.equal(liquidityValues({ stage: "concept", askedFields: null, baseMinDscr: null, dsraMonths: null })[0]?.text, "Not asked at concept stage");
  assert.equal(cover(null)?.text, "Not provided");
  assert.equal(liquidityValues({ stage: "construction", askedFields: ["stage.capex"], baseMinDscr: null, dsraMonths: null })[0]?.text, "Not asked at construction stage");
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
it("a stored minimum DSCR renders as the base case figure", () => {
  const row = liquidityValues({ stage: "development", askedFields: ["project_case.base.min_dscr"], baseMinDscr: 1.35, dsraMonths: null })[0];
  assert.deepEqual(row, { label: "Minimum DSCR (base case)", text: "1.35x", absent: false });
});
it("minimum DSCR is asked from development onward under the key the Liquidity block reads", () => {
  const field = (stage: Stage) => fieldsForDocument({ ...emptyDocument(), stage }).find((f) => f.key === "min_dscr");
  assert.equal(field("concept"), undefined);
  assert.equal(field("feasibility"), undefined);
  assert.equal(field("development")?.integer, undefined);
  assert.equal(stageChecklist("development").includes("project_case.base.min_dscr"), true);
  assert.equal(stageChecklist("feasibility").includes("project_case.base.min_dscr"), false);
  const ok = documentSchema.safeParse({ ...emptyDocument(), stage: "development", answers: { min_dscr: "1.35" } }).error?.issues.filter((i) => i.path[1] === "min_dscr") ?? [];
  assert.equal(ok.length, 0);
});
it("a saved value survives a document that omits the key, and a present blank key still clears it", () => {
  const sql = readFileSync(new URL("../../drizzle/migrations/0058_guard_dsra_months_and_store_base_min_dscr.sql", import.meta.url), "utf8");
  const patched = sql.split("$r$")[3] ?? "";
  // The write as the function runs it, modelled on the two guards in the migration.
  assert.match(patched, /dsra_months=CASE WHEN a \? 'dsra_months' THEN excluded\.dsra_months ELSE cur\.dsra_months END/);
  assert.match(patched, /IF a \? 'min_dscr' THEN INSERT INTO public\.project_case\(project_id,name,min_dscr\) VALUES\(pid,'base',nullif\(a->>'min_dscr',''\)::numeric\) ON CONFLICT\(project_id,name\) DO UPDATE SET min_dscr=excluded\.min_dscr; END IF;/);
  const write = (stored: number | null, answers: Record<string, string>, key: string) =>
    key in answers ? (answers[key]?.trim() ? Number(answers[key]) : null) : stored;
  const earlier = parseDocument(JSON.parse(JSON.stringify({ ...emptyDocument(), stage: "concept", answers: { title: "A" } })));
  assert.equal(write(6, earlier?.answers ?? {}, "dsra_months"), 6);
  assert.equal(write(1.35, earlier?.answers ?? {}, "min_dscr"), 1.35);
  assert.equal(write(6, { dsra_months: "" }, "dsra_months"), null);
  assert.equal(write(1.35, { min_dscr: "1.4" }, "min_dscr"), 1.4);
});
