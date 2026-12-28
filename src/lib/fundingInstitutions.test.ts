import { it } from "node:test";
import assert from "node:assert/strict";
import { bareDomain, groupInstitutions, hasSourceAndLink, institutionCountry, institutionRows, institutionScope, institutionSummary, sourcedShare } from "./fundingInstitutions";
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
  assert.deepEqual(institutionSummary(live, rows), { institutions: 5, memberStates: 4, programmes: 8, withWebsite: 2, sourcedAndLinked: 0 });
});
it("country shows code and name, or the scope word where there is no single country", () => {
  assert.equal(institutionScope(bafa), "DE Germany");
  assert.equal(institutionScope(cinea), "EU-wide");
  assert.equal(institutionScope(eib), "Multilateral");
});
it("the source-and-link share is derived and never rounded up to 100", () => {
  assert.equal(hasSourceAndLink({ institution: null, country_codes: [], official_url: "https://a.eu", source_urls: ["https://a.eu/doc"] }), true);
  assert.equal(hasSourceAndLink({ institution: null, country_codes: [], official_url: "https://a.eu", source_urls: [] }), false);
  assert.equal(hasSourceAndLink({ institution: null, country_codes: [], official_url: " ", source_urls: ["https://a.eu/doc"] }), false);
  assert.equal(sourcedShare(22, 39), 56);
  assert.equal(sourcedShare(199, 200), 99);
  assert.equal(sourcedShare(39, 39), 100);
  assert.equal(sourcedShare(0, 0), null);
});
it("the country badge is the code, EU for an EU body, with the scope taken from its programmes", () => {
  const { rows } = institutionRows(live);
  const of = (id: string) => institutionCountry(rows.find((row) => row.institution.id === id)!);
  assert.deepEqual(of("BAFA"), { code: "DE", name: "Germany" });
  assert.deepEqual(of("CINEA"), { code: "EU", name: "2 member states" });
  assert.deepEqual(of("EIB"), { code: "INT", name: "3 member states" });
});
it("the official page link text is the bare domain", () => {
  assert.equal(bareDomain("https://www.eib.org"), "eib.org");
  assert.equal(bareDomain("https://cinea.ec.europa.eu/programmes"), "cinea.ec.europa.eu");
  assert.equal(bareDomain("not a url"), null);
  assert.equal(bareDomain(null), null);
});
