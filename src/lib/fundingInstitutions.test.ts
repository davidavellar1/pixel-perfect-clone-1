import { it } from "node:test";
import assert from "node:assert/strict";
import { groupInstitutions, institutionRows, institutionScope, institutionSummary } from "./fundingInstitutions";
import { isLive, type FundingEntry, type Institution } from "./funding";

const inst = (id: string, extra: Partial<Institution>): Institution =>
  ({ id, slug: id, name: id, short_name: null, country_code: null, kind: "national_fund", website: null, description: null, ...extra }) as Institution;
const eib = inst("EIB", { kind: "multilateral", website: "https://www.eib.org" });
const cinea = inst("CINEA", { kind: "eu_body" });
const bafa = inst("BAFA", { country_code: "DE", website: "https://www.bafa.de" });
const rvo = inst("RVO", { country_code: "NL" });
const sab = inst("SAB", { country_code: "DE", kind: "regional_body" });
const programme = (institution: Institution | null, country_codes: string[], status = "active") =>
  ({ institution, institution_id: institution?.id ?? null, country_codes, status }) as FundingEntry;
const catalogue = [
  programme(eib, ["DE", "FR", "NO"]), programme(eib, ["PL"]), programme(cinea, ["DE", "FR"]),
  programme(bafa, ["DE"]), programme(bafa, ["DE"]), programme(bafa, ["DE"]),
  programme(rvo, ["NL"]), programme(rvo, ["NL"], "paused"), programme(sab, ["DE"]),
];
const live = catalogue.filter(isLive);

it("every programme resolves to exactly one institution", () => {
  const { rows, unlinked } = institutionRows(live);
  assert.equal(unlinked, 0);
  for (const entry of live) assert.equal(rows.filter((row) => row.institution.id === entry.institution_id).length, 1);
  assert.equal(institutionRows([...live, programme(null, ["DE"])]).unlinked, 1);
});
it("the per-institution counts sum to the number of live programmes", () => {
  const { rows } = institutionRows(live);
  assert.equal(rows.reduce((sum, row) => sum + row.programmes, 0), live.length);
  assert.equal(rows.find((row) => row.institution.id === "RVO")?.programmes, 1);
  assert.equal(rows.find((row) => row.institution.id === "BAFA")?.programmes, 3);
});
it("groups follow the fixed order, merge EU and multilateral, and count their own rows", () => {
  const groups = groupInstitutions(institutionRows(live).rows);
  assert.deepEqual(groups.map((g) => [g.label, g.rows.length]), [["EU and multilateral", 2], ["National funds", 2], ["Regional bodies", 1]]);
});
it("the four counts come from the data", () => {
  const { rows } = institutionRows(live);
  assert.deepEqual(institutionSummary(live, rows), { institutions: 5, memberStates: 4, programmes: 8, withWebsite: 2 });
});
it("country shows code and name, or the scope word where there is no single country", () => {
  assert.equal(institutionScope(bafa), "DE Germany");
  assert.equal(institutionScope(cinea), "EU-wide");
  assert.equal(institutionScope(eib), "Multilateral");
});
