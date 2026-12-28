import { it } from "node:test";
import assert from "node:assert/strict";
import { gateCounts, overviewTiles, waitingOnYou } from "./overview";
import type { AccessRequestRow } from "./access";

const NOW = new Date("2026-12-28T12:00:00Z"); // a Monday
const request = (over: Partial<AccessRequestRow>): AccessRequestRow => ({
  id: "r1", project_id: "p1", investor_user_id: "u1", state: "pending", status: "requested",
  requested_at: "2026-12-23T09:00:00Z", submitted_at: "2026-12-23T09:00:00Z", decided_at: null,
  developer_question_at: null, investor_reply_at: null, ...over,
} as AccessRequestRow);
const own = new Map([["p1", { title: "Lyon network", ref: "ref-1" }]]);
const teasers = new Map([["p2", { title: "Geothermal, greenfield, Germany", ref: "ref-2" }]]);
const listing = (id: string, visibility = "listed", stage = "development") => ({ id, visibility, lifecycle_stage: stage, asked_fields: null });

it("a member with nothing on either side still gets all four tiles at zero", () => {
  const tiles = overviewTiles({ interests: [], listings: [], offers: [] });
  assert.deepEqual(tiles.map((t) => t.label), ["Projects invested in", "Projects listed", "Capital committed", "Capital being sought"]);
  assert.deepEqual(tiles.map((t) => t.value), ["0", "0", "EUR 0", "EUR 0"]);
  assert.equal(tiles.every((t) => t.caption.length > 0 && !t.absent), true);
});
it("invested counts closed deals only and committed sums their indicated commitment", () => {
  const tiles = overviewTiles({ interests: [
    { project_id: "a", stage: "closed", indicated_commitment: 8_000_000 },
    { project_id: "b", stage: "financial_close", indicated_commitment: null },
    { project_id: "c", stage: "data_room", indicated_commitment: 5_000_000 },
  ], listings: [], offers: [] });
  assert.equal(tiles[0]?.value, "2");
  assert.equal(tiles[2]?.value, "EUR 8.0M");
  assert.match(tiles[2]?.caption ?? "", /1 of 2 closed deals/);
});
it("a closed deal with no amount recorded is a typed absence, never zero", () => {
  const tile = overviewTiles({ interests: [{ project_id: "a", stage: "closed", indicated_commitment: null }], listings: [], offers: [] })[2];
  assert.deepEqual([tile?.value, tile?.absent], ["Not provided", true]);
});
it("listed counts live listings only and sought sums their stated equity", () => {
  const tiles = overviewTiles({ interests: [], listings: [listing("a"), listing("b"), listing("c", "draft")], offers: [
    { project_id: "a", equity_sought: 4_000_000 }, { project_id: "c", equity_sought: 9_000_000 },
  ] });
  assert.equal(tiles[1]?.value, "2");
  assert.equal(tiles[3]?.value, "EUR 4.0M");
  assert.match(tiles[3]?.caption ?? "", /1 of 2 listed projects/);
});
it("listings that state no equity amount read as the typed absence for their stage", () => {
  const sought = (stage: string) => overviewTiles({ interests: [], listings: [listing("a", "listed", stage)], offers: [] })[3];
  assert.deepEqual([sought("concept")?.value, sought("concept")?.absent], ["Not asked at concept stage", true]);
  assert.equal(sought("development")?.value, "Not provided");
});
it("waiting on you lists the developer's decisions and the investor's unanswered question, longest first", () => {
  const items = waitingOnYou({ now: NOW, own, teasers, incoming: [
    request({ id: "a" }),
    request({ id: "b", state: "granted", decided_at: "2026-12-24T09:00:00Z" }),
    request({ id: "c", developer_question_at: "2026-12-24T09:00:00Z" }),
    request({ id: "d", state: "declined" }),
    request({ id: "e", state: "granted_full" }),
  ], outgoing: [
    request({ id: "f", project_id: "p2", developer_question_at: "2026-12-28T08:00:00Z" }),
    request({ id: "g", project_id: "p2" }),
    request({ id: "h", project_id: "p2", developer_question_at: "2026-12-24T08:00:00Z", investor_reply_at: "2026-12-24T10:00:00Z" }),
  ] });
  assert.deepEqual(items.map((i) => i.id), ["decide-a", "room-b", "reply-f"]);
  assert.deepEqual(items.map((i) => i.to), ["/app/access-requests?request=a", "/app/data-room-requests?request=b", "/app/projects/ref-2"]);
  assert.deepEqual(items.map((i) => i.waited), ["Waiting 3 working days", "Waiting 2 working days", "Waiting since today"]);
  assert.equal(items[2]?.project, "Geothermal, greenfield, Germany");
  assert.equal(waitingOnYou({ now: NOW, own, teasers, incoming: [], outgoing: [] }).length, 0);
});
it("a lapsed request is no longer waiting on anyone", () => {
  assert.equal(waitingOnYou({ now: NOW, own, teasers, incoming: [request({ submitted_at: "2026-12-01T09:00:00Z" })], outgoing: [] }).length, 0);
});
it("gate counts are plain counts at qualification, acceptance and data room", () => {
  assert.deepEqual(gateCounts([request({}), request({ state: "granted" }), request({ state: "granted_full" }), request({ state: "declined" })], NOW), { qualification: 4, acceptance: 2, dataRoom: 1 });
  assert.deepEqual(gateCounts([], NOW), { qualification: 0, acceptance: 0, dataRoom: 0 });
});
