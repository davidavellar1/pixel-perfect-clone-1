import { it } from "node:test";
import assert from "node:assert/strict";
import { isLive, programmeFit, type FundingProgramme, type OwnProject } from "./funding";

const programme = (extra: Partial<FundingProgramme>): FundingProgramme => ({
  country_codes: ["FR"], regions: [], stages: ["construction"], technologies: ["geothermal"],
  project_types: ["greenfield"], applicant_types: ["municipality"], status: "active", ...extra,
} as FundingProgramme);
const project = (extra: Partial<OwnProject>): OwnProject => ({
  id: "p", public_ref: "r", title: "Network A", country_code: "FR", lifecycle_stage: "construction",
  technology: "geothermal", project_type: "greenfield", applicantType: "municipality", ...extra,
} as OwnProject);
const results = (p: FundingProgramme, o: OwnProject) => programmeFit(p, o).rows.map((r) => r.result);

it("a project meeting all five recorded criteria fits 5 of 5", () => {
  const fit = programmeFit(programme({}), project({}));
  assert.equal(fit.matched, 5);
  assert.equal(fit.total, 5);
});
it("an empty or null list on the programme is no restriction and counts as a match", () => {
  const open = programme({ country_codes: [], stages: [], technologies: [], project_types: [], applicant_types: [] });
  assert.equal(programmeFit(open, project({ country_code: "DK", applicantType: null })).matched, 5);
  const nulls = programme({ stages: null as unknown as string[] });
  assert.equal(programmeFit(nulls, project({ lifecycle_stage: "concept" })).rows[1]?.result, "match");
});
it("each mismatch lowers the count by one", () => {
  assert.deepEqual(results(programme({}), project({ country_code: "DK", technology: "solar_thermal" })),
    ["no_match", "match", "no_match", "match", "match"]);
  assert.equal(programmeFit(programme({}), project({ country_code: "DK", technology: "solar_thermal" })).matched, 3);
});
it("an applicant type we do not hold is not assessable and is not counted as a match", () => {
  const fit = programmeFit(programme({}), project({ applicantType: null }));
  assert.equal(fit.rows[4]?.result, "not_assessable");
  assert.equal(fit.matched, 4);
  assert.equal(fit.failed, 0);
});
it("only the live status is shown", () => {
  assert.equal(isLive({ status: "active" }), true);
  assert.equal(isLive({ status: "paused" }), false);
  assert.equal(isLive({ status: "draft" }), false);
});
