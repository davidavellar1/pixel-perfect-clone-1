import { AlertTriangle, Percent, TrendingUp } from "lucide-react";
import { CASE_LABEL, CASE_ORDER, asOfLine, pct, type CaseRecord, type MarginRecord } from "@/data/investorGrade";
import type { ProjectDetail } from "@/lib/blankProject";
import { ProjectFieldValue } from "./ProjectFieldValue";
import { liquidityValues } from "@/lib/liquidity";

/** Margin cards. First section of the Financial tab. */
export const MarginSection = ({ margin, project, asOf }: { margin: MarginRecord | null; project: ProjectDetail; asOf?: string | null }) => (
  <div>
    <div className="mb-3 flex items-center gap-2">
      <Percent className="h-5 w-5 text-accent" />
      <h2 className="font-serif text-2xl font-bold text-foreground">Margin</h2>
    </div>
    <div className="mb-2 border-t border-border" />
    <p className="mb-4 text-xs text-muted-foreground">{asOfLine("Financial information", asOf)}. All figures are developer-stated.</p>

    {!margin ? (
      <p className="rounded-xl border border-border bg-muted/50 p-5 text-sm text-muted-foreground">
        <ProjectFieldValue fieldKey="margin_profile.heat_purchase_price" stage={project.stage} askedFields={project.askedFields} />
      </p>
    ) : (
      <>
        <div className="grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
          {[
            { label: "Heat purchase price paid to host", value: margin.heat_purchase_price, index: margin.purchase_index },
            { label: "Customer tariff", value: margin.customer_tariff, index: margin.tariff_index },
            { label: "Gross spread", value: margin.gross_spread, index: margin.opex_per_kwh ? `Opex ${margin.opex_per_kwh} per kWh` : null },
          ].filter(card => card.value != null || card.index != null).map((card) => (
            <div key={card.label} className="rounded-xl border border-border bg-muted/50 p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{card.label}</p>
              <p className="mt-1 font-serif text-2xl font-bold text-foreground">
                {card.value !== null && card.value !== undefined ? `${card.value} per kWh` : null}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{card.index}</p>
            </div>
          ))}
        </div>
        {margin.purchase_floor_cap && (
          <p className="mt-3 text-sm text-muted-foreground">Purchase floor and cap: {margin.purchase_floor_cap}</p>
        )}
        {margin.indexation_mismatch_note && (
          <div className="mt-4 flex gap-3 rounded-xl border border-warning-border bg-warning-soft p-5 text-sm text-warning-foreground">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{margin.indexation_mismatch_note}</p>
          </div>
        )}
      </>
    )}
  </div>
);

interface CasesProps {
  cases: CaseRecord[];
  project: ProjectDetail;
  breakeven: { dscr1x: number | null; irrZero: number | null; contracted: number | null };
}

/** Cases and sensitivities table plus the break-even callout. */
export const CasesSection = ({ cases, project, breakeven }: CasesProps) => {
  const ordered = CASE_ORDER.map((name) => cases.find((c) => c.name === name)).filter(Boolean) as CaseRecord[];
  const tone: Record<CaseRecord["name"], string> = {
    base: "bg-card",
    downside: "bg-warning-soft",
    stress: "bg-destructive-soft",
    upside: "bg-success-soft",
  };

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <TrendingUp className="h-5 w-5 text-accent" />
        <h2 className="font-serif text-2xl font-bold text-foreground">Cases and sensitivities</h2>
      </div>
      <div className="mb-4 border-t border-border" />

      {ordered.length === 0 ? (
        <p className="rounded-xl border border-border bg-muted/50 p-5 text-sm text-muted-foreground">
          <ProjectFieldValue fieldKey="project_case.base.equity_irr_pct" stage={project.stage} askedFields={project.askedFields} />
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  {["Case", "Connections", "Power price", "Capex variance", "Equity IRR", "Min DSCR"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ordered.map((row) => (
                  <tr key={row.name} className={tone[row.name]}>
                    <td className="px-4 py-3.5 font-semibold text-foreground">{CASE_LABEL[row.name]}</td>
                    <td className="px-4 py-3.5 text-foreground"><ProjectFieldValue fieldKey={`project_case.${row.name}.connections`} stage={project.stage} askedFields={project.askedFields} value={row.connections} /></td>
                    <td className="px-4 py-3.5 text-foreground"><ProjectFieldValue fieldKey={`project_case.${row.name}.power_price`} stage={project.stage} askedFields={project.askedFields} value={row.power_price} /></td>
                    <td className="px-4 py-3.5 text-foreground"><ProjectFieldValue fieldKey={`project_case.${row.name}.capex_variance_pct`} stage={project.stage} askedFields={project.askedFields} value={pct(row.capex_variance_pct, 0)} /></td>
                    <td className="px-4 py-3.5 text-foreground"><ProjectFieldValue fieldKey={`project_case.${row.name}.equity_irr_pct`} stage={project.stage} askedFields={project.askedFields} value={row.equity_irr_pct == null ? null : `${pct(row.equity_irr_pct)} (${CASE_LABEL[row.name].toLowerCase()})`} /></td>
                    <td className="px-4 py-3.5 text-foreground"><ProjectFieldValue fieldKey={`project_case.${row.name}.min_dscr`} stage={project.stage} askedFields={project.askedFields} value={row.min_dscr == null ? null : `${row.min_dscr}x (${CASE_LABEL[row.name].toLowerCase()})`} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(breakeven.dscr1x != null || breakeven.irrZero != null) && <div className="mt-4 rounded-xl border border-accent/30 bg-accent/5 p-5 text-sm">
        <p className="mb-1 font-semibold text-foreground">Break-even (base case)</p>
        <p className="text-muted-foreground">
          {breakeven.dscr1x != null && <>Debt service cover (base case) reaches 1.00x at {breakeven.dscr1x} connections. </>}
          {breakeven.irrZero != null && <>Equity IRR (base case) reaches zero at {breakeven.irrZero} connections. </>}
          {breakeven.contracted != null && <>{breakeven.contracted} contracted connections today. </>}Developer-stated.
        </p>
      </div>}

    </div>
  );
};

/** Liquidity: minimum cover from the base case row and the reserve account. Two values only. */
export const LiquiditySection = ({ cases, project, dsraMonths }: { cases: CaseRecord[]; project: ProjectDetail; dsraMonths: number | null }) => {
  const values = liquidityValues({
    stage: project.stage,
    askedFields: project.askedFields,
    baseMinDscr: cases.find((row) => row.name === "base")?.min_dscr ?? null,
    dsraMonths,
  });
  return (
    <div className="rounded-xl border border-border bg-muted/50 p-5">
      <h3 className="mb-3 font-semibold text-foreground">Liquidity</h3>
      <dl className="grid gap-4 sm:grid-cols-2">
        {values.map((item) => (
          <div key={item.label}>
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className={item.absent ? "mt-1 text-sm text-muted-foreground" : "mt-1 text-lg font-semibold text-foreground"}>{item.text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">Developer-stated. Minimum DSCR is the base case figure.</p>
    </div>
  );
};
