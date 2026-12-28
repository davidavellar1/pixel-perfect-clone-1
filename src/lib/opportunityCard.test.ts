import { it } from "node:test";
import assert from "node:assert/strict";
import { cardStat, filterOpportunities, NO_FILTERS, offtakeStat, resultSummary, stageKey, technologyAccent } from "./opportunityCard";

const rows = [
  { id: "a", country: "France", technology: "Geothermal", stage: "Concept", capacityBand: "Under 10 MW", minTicketBand: null },
  { id: "b", country: "Denmark", technology: "Geothermal", stage: "Ready To Build", capacityBand: "50+ MW", minTicketBand: "EUR 10M+" },
  { id: "c", country: "France", technology: "Hybrid", stage: "Construction", capacityBand: "Under 10 MW", minTicketBand: "EUR 1-3M" },
];

it("a displayed stage label maps to its wizard stage", () => {
  assert.equal(stageKey("Ready To Build"), "development");
  assert.equal(stageKey("Pre Feasibility"), "concept");
  assert.equal(stageKey("Commissioning"), "construction");
});
it("an absent card figure takes the typed absence, never a dash or a zero", () => {
  assert.deepEqual(cardStat("stage.minTicket", "Concept", null), { text: "Not asked at concept stage", absent: true });
  assert.deepEqual(cardStat("stage.minTicket", "Ready To Build", null), { text: "Not provided", absent: true });
  assert.deepEqual(cardStat("stage.capex", "Concept", ""), { text: "Not provided", absent: true });
  assert.deepEqual(cardStat("stage.capacity", "Concept", "Under 10 MW"), { text: "Under 10 MW", absent: false });
});
it("offtake committed is a percentage with its bar, a real zero included, or a typed absence without a bar", () => {
  assert.deepEqual(offtakeStat("Development", 62.4), { text: "62%", absent: false, pct: 62.4 });
  assert.deepEqual(offtakeStat("Feasibility", 0), { text: "0%", absent: false, pct: 0 });
  assert.deepEqual(offtakeStat("Development", null), { text: "Not provided", absent: true, pct: null });
  assert.deepEqual(offtakeStat("Concept", null), { text: "Not asked at concept stage", absent: true, pct: null });
});
it("the five filters narrow the list and all stages keeps every lifecycle stage", () => {
  assert.equal(filterOpportunities(rows, NO_FILTERS).length, 3);
  assert.deepEqual(filterOpportunities(rows, { ...NO_FILTERS, stage: "development" }).map((r) => r.id), ["b"]);
  assert.deepEqual(filterOpportunities(rows, { ...NO_FILTERS, country: "France", capacityBand: "Under 10 MW", technology: "Hybrid" }).map((r) => r.id), ["c"]);
  assert.deepEqual(filterOpportunities(rows, { ...NO_FILTERS, minTicketBand: "EUR 10M+" }).map((r) => r.id), ["b"]);
});
it("the result line counts projects and distinct countries", () => {
  assert.equal(resultSummary(rows), "3 projects across 2 countries");
  assert.equal(resultSummary(rows.slice(1, 2)), "1 project across 1 country");
  assert.equal(resultSummary([]), "0 projects across 0 countries");
});
it("every technology has an accent and an unknown one falls back to the brand colour", () => {
  assert.equal(technologyAccent("Waste Heat Recovery"), "bg-chart-1");
  assert.equal(technologyAccent("something else"), "bg-primary");
});
