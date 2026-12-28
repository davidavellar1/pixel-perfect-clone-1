import { it } from "node:test";
import assert from "node:assert/strict";
import { lockInGap, lockInPosition } from "./lockIn";

const all = { connectionObligation: "mandatory", thirdPartyAccess: "no", priceOversight: "regulated", paymentModel: "direct_user" };

it("mandatory connection without third-party access is compulsory connection", () => {
  assert.equal(lockInPosition(all).position, "compulsory");
});
it("no obligation, open access and consumption or direct payment is free choice", () => {
  assert.equal(lockInPosition({ ...all, connectionObligation: "none", thirdPartyAccess: "yes", paymentModel: "user_driven" }).position, "free_choice");
  assert.equal(lockInPosition({ ...all, connectionObligation: "none", thirdPartyAccess: "yes" }).position, "free_choice");
});
it("every other complete combination is quasi-compulsory", () => {
  assert.equal(lockInPosition({ ...all, thirdPartyAccess: "yes" }).position, "quasi_compulsory");
  assert.equal(lockInPosition({ ...all, connectionObligation: "conditional" }).position, "quasi_compulsory");
  assert.equal(lockInPosition({ ...all, connectionObligation: "none", thirdPartyAccess: "yes", paymentModel: "availability" }).position, "quasi_compulsory");
});
it("price oversight does not move the position", () => {
  for (const priceOversight of ["regulated", "ex post", "none"]) assert.equal(lockInPosition({ ...all, priceOversight }).position, "compulsory");
});
it("a missing input gives no position and is named", () => {
  const result = lockInPosition({ ...all, thirdPartyAccess: null, priceOversight: " " });
  assert.equal(result.position, null);
  assert.deepEqual(result.missing, ["thirdPartyAccess", "priceOversight"]);
  assert.equal(lockInGap(result), "No position is shown. Missing: third-party access, price oversight.");
});
it("free text the rule does not read is never interpreted", () => {
  const result = lockInPosition({ ...all, connectionObligation: "Municipal zoning may require connection" });
  assert.equal(result.position, null);
  assert.deepEqual(result.unreadable, ["connectionObligation"]);
  assert.equal(lockInGap(lockInPosition(all)), null);
});
