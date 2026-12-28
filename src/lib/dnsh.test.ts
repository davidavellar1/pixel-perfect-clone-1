import { it } from "node:test";
import assert from "node:assert/strict";
import { dnshView } from "./dnsh";
import { emptyDocument } from "./submission/stageSchema";

const doc = (answers: Record<string, string>, askedFields?: string[]) => ({ ...emptyDocument(), stage: "development" as const, answers, ...(askedFields ? { askedFields } : {}) });

it("an unanswered assessment is a typed absence, never six invented rows", () => {
  assert.deepEqual(dnshView(doc({}), "development"), { kind: "absent", text: "Not provided" });
  assert.deepEqual(dnshView(null, "concept"), { kind: "absent", text: "Not asked at concept stage" });
});
it("a row is assessed only when the developer recorded a position or a statement", () => {
  const view = dnshView(doc({ dnsh: "Self-assessed", dnshDate: "2026-03-01", dnshStatus0: "Substantial contribution", dnshText2: "Closed loop, no abstraction." }), "development");
  assert.equal(view.kind, "recorded");
  if (view.kind !== "recorded") return;
  assert.equal(view.rows.length, 6);
  assert.deepEqual(view.rows.map((row) => row.assessed), [true, false, true, false, false, false]);
  assert.equal(view.rows[2]?.text, "Closed loop, no abstraction.");
  assert.equal(view.date, "2026-03-01");
  assert.equal(view.attribution, "Self-assessed by the developer.");
});
it("not assessed overall leaves every row not assessed, whatever older answers remain", () => {
  const view = dnshView(doc({ dnsh: "Not assessed", dnshStatus0: "Addressed", dnshText0: "Old text" }), "development");
  assert.equal(view.kind === "recorded" && view.rows.every((row) => !row.assessed && row.text === null), true);
});
