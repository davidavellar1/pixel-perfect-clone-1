import type { SubmissionDocument } from "@/lib/submission/stageSchema";
import { fieldsForDocument } from "@/lib/submission/stageSchema";
import { fundingAssumptionLines } from "@/lib/submission/disclosures";
import { Dl, DlRow, RecordCard, Src } from "./record";

/** Questions that render in their own block on the record, not in the generic answer list. */
const OWN_BLOCK = new Set(["dsra_months", "min_dscr", "payment_model", "network_mean_age_years", "predominant_pipe_type", "condition_survey"]);
const sections: Record<string, string[]> = { Summary: ["risks"], Technical: ["technical", "construction", "actuals"], Financial: ["financial"], Sustainability: ["sustainability"], Structure: ["access"] };
const ACTUALS: [string, string][] = [["year", "Year"], ["output", "Output GWh"], ["losses", "Losses percent"], ["revenue", "Revenue EUR"], ["opex", "Opex EUR"]];

/** The developer's remaining answers for a tab, as labelled rows in the record card layout. */
export function StageEvidenceSection({ document, tab }: { document: SubmissionDocument | null; tab: string }) {
  if (!document) return null;
  const fields = fieldsForDocument(document).filter((f) => sections[tab]?.includes(f.section) && !OWN_BLOCK.has(f.key) && !f.key.startsWith("dnsh") && document.answers[f.key]?.trim());
  const date = document.answers["asOf"];
  const rows = tab === "Technical" ? document.rows["actuals"] ?? [] : [];
  const notes = tab === "Financial" ? [...fundingAssumptionLines(document), ...(document.answers["fundingPlan"] === "none" ? ["Public funding: Not applicable to this project"] : [])] : [];
  if (!fields.length && !rows.length && !notes.length) return null;
  const head = "pb-2 pr-3 text-left align-bottom text-[10.5px] font-semibold uppercase tracking-[.07em] text-muted-foreground";
  return <div className="mt-4 grid gap-4">
    {(fields.length > 0 || notes.length > 0) && <RecordCard title={tab === "Summary" ? "Named risks and exposed assumption" : tab === "Sustainability" ? "Developer-stated environmental position" : "Further developer-stated information"}>
      {fields.length > 0 && <Dl>{fields.map((f) => <DlRow key={f.key} label={f.label}>{document.answers[f.key]}</DlRow>)}</Dl>}
      {notes.map((line) => <p key={line} className="mt-2 text-[12.5px] text-muted-foreground">{line}</p>)}
      <Src><b>Developer-stated</b>{date ? `, as of ${date}` : ""}.</Src>
    </RecordCard>}
    {rows.length > 0 && <RecordCard title="Operating actuals">
      <div className="overflow-x-auto"><table className="w-full min-w-[560px] table-fixed border-collapse text-[13px]">
        <thead><tr className="border-b border-border">{ACTUALS.map(([key, label], index) => <th key={key} scope="col" className={`${head} ${index ? "text-right" : ""} ${index === ACTUALS.length - 1 ? "pr-0" : ""}`}>{label}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-border last:border-0">{ACTUALS.map(([key], index) => <td key={key} className={`py-[9px] pr-3 align-top tabular-nums ${index ? "text-right" : ""} ${index === ACTUALS.length - 1 ? "pr-0" : ""}`}>{r[key]}</td>)}</tr>)}</tbody>
      </table></div>
      <Src><b>Developer-stated</b>{date ? `, as of ${date}` : ""}.</Src>
    </RecordCard>}
  </div>;
}
