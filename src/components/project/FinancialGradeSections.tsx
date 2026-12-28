import { AlertTriangle } from "lucide-react";
import { CASE_LABEL, CASE_ORDER, pct, type CaseRecord, type MarginRecord } from "@/data/investorGrade";
import type { ProjectDetail } from "@/lib/blankProject";
import { cn } from "@/lib/utils";
import { ProjectFieldValue } from "./ProjectFieldValue";
import { Absent, DlRow, RecordCard, Src } from "./record";

/** Margin rows for the revenue card. Rows the developer left empty are omitted; no margin record gives one typed absence. */
export const MarginRows = ({ margin, project }: { margin: MarginRecord | null; project: ProjectDetail }) => {
  if (!margin) return <DlRow label="Margin"><Absent><ProjectFieldValue fieldKey="margin_profile.heat_purchase_price" stage={project.stage} askedFields={project.askedFields} /></Absent></DlRow>;
  const rows = [
    { label: "Heat purchase price", value: margin.heat_purchase_price, sub: margin.purchase_index },
    { label: "Customer tariff", value: margin.customer_tariff, sub: margin.tariff_index },
    { label: "Gross spread", value: margin.gross_spread, sub: margin.opex_per_kwh ? `Opex ${margin.opex_per_kwh} per kWh` : null },
  ].filter((row) => row.value != null || row.sub != null);
  return <>
    {rows.map((row) => <DlRow key={row.label} label={row.label} sub={row.sub ?? undefined}>{row.value != null ? `${row.value} per kWh` : <Absent>Not provided</Absent>}</DlRow>)}
    {margin.purchase_floor_cap && <DlRow label="Purchase floor and cap">{margin.purchase_floor_cap}</DlRow>}
  </>;
};
export const MarginNote = ({ margin }: { margin: MarginRecord | null }) => margin?.indexation_mismatch_note ? <div className="mt-3 flex gap-2.5 rounded-[9px] border border-warning-border bg-warning-soft px-3 py-2.5 text-[12.5px] text-warning-foreground">
  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /><p>{margin.indexation_mismatch_note}</p>
</div> : null;

interface CasesProps {
  cases: CaseRecord[];
  project: ProjectDetail;
  breakeven: { dscr1x: number | null; irrZero: number | null; contracted: number | null };
}

/** Cases and sensitivities: one row per case, every return and cover figure carrying its case label. */
export const CasesSection = ({ cases, project, breakeven }: CasesProps) => {
  const ordered = CASE_ORDER.map((name) => cases.find((c) => c.name === name)).filter(Boolean) as CaseRecord[];
  const head = "pb-2 pr-3 text-left align-bottom text-[10.5px] font-semibold uppercase tracking-[.07em] text-muted-foreground";
  const cell = "py-[9px] pr-3 align-top tabular-nums";
  return <RecordCard title="Cases and sensitivities">
    {ordered.length === 0 ? <Absent><ProjectFieldValue fieldKey="project_case.base.equity_irr_pct" stage={project.stage} askedFields={project.askedFields} /></Absent> :
      <div className="overflow-x-auto"><table className="w-full min-w-[640px] table-fixed border-collapse text-[13px]">
        <thead><tr className="border-b border-border">{["Case", "Connections", "Power price", "Capex variance", "Equity IRR", "Min DSCR"].map((h, index) => <th key={h} scope="col" className={cn(head, index > 0 && "text-right", index === 5 && "pr-0")}>{h}</th>)}</tr></thead>
        <tbody>{ordered.map((row) => {
          const values: [string, string | number | null][] = [
            ["connections", row.connections], ["power_price", row.power_price], ["capex_variance_pct", pct(row.capex_variance_pct, 0)],
            ["equity_irr_pct", row.equity_irr_pct == null ? null : `${pct(row.equity_irr_pct)} (${CASE_LABEL[row.name].toLowerCase()})`],
            ["min_dscr", row.min_dscr == null ? null : `${row.min_dscr}x (${CASE_LABEL[row.name].toLowerCase()})`],
          ];
          return <tr key={row.name} className="border-b border-border last:border-0">
            <th scope="row" className={cn(cell, "text-left font-semibold")}>{CASE_LABEL[row.name]}</th>
            {values.map(([key, value], index) => <td key={key} className={cn(cell, "text-right", index === 4 && "pr-0", value == null && "text-[12.5px] text-muted-foreground")}><ProjectFieldValue fieldKey={`project_case.${row.name}.${key}`} stage={project.stage} askedFields={project.askedFields} value={value} /></td>)}
          </tr>;
        })}</tbody>
      </table></div>}
    <Src><b>Developer-stated.</b>
      {breakeven.dscr1x != null && <> Debt service cover (base case) reaches 1.00x at {breakeven.dscr1x} connections.</>}
      {breakeven.irrZero != null && <> Equity IRR (base case) reaches zero at {breakeven.irrZero} connections.</>}
      {(breakeven.dscr1x != null || breakeven.irrZero != null) && breakeven.contracted != null && <> {breakeven.contracted} contracted connections today.</>}
    </Src>
  </RecordCard>;
};
