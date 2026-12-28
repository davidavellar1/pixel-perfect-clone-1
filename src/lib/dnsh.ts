import { absenceCopy, resolveProjectField } from "./projectAbsence";
import { OBJECTIVES, type SubmissionDocument } from "./submission/stageSchema";

export type DnshRow = { objective: string; assessed: boolean; position: string | null; text: string | null };
export type DnshView =
  | { kind: "absent"; text: string }
  | { kind: "recorded"; status: string; date: string | null; rows: DnshRow[]; attribution: string };

/**
 * Do no significant harm, from the developer's own answers. A row is assessed when the overall
 * status is not "Not assessed" and the developer recorded a position or a statement for it.
 * Assessed or not assessed, and the text. No score and no pass or fail.
 */
export function dnshView(document: SubmissionDocument | null | undefined, stage: string): DnshView {
  const status = document?.answers["dnsh"]?.trim() || null;
  const resolved = resolveProjectField("stage.dnsh", stage, status, document?.askedFields);
  if (resolved.kind === "absence") return { kind: "absent", text: absenceCopy(resolved, stage) };
  const any = resolved.value !== "Not assessed";
  const rows = OBJECTIVES.map((objective, index) => {
    const position = any ? document?.answers[`dnshStatus${index}`]?.trim() || null : null;
    const text = any ? document?.answers[`dnshText${index}`]?.trim() || null : null;
    return { objective, assessed: Boolean(position || text), position, text };
  });
  const attribution = resolved.value === "Self-assessed" ? "Self-assessed by the developer."
    : resolved.value === "Third-party reviewed" ? "The developer states that a third party reviewed this assessment. The reviewer is not named on this record."
    : "The developer states that no assessment has been made.";
  return { kind: "recorded", status: resolved.value, date: any ? document?.answers["dnshDate"]?.trim() || null : null, rows, attribution };
}
