import { FEE_SENTENCE } from "@/lib/fee";
import type { ProjectDetail } from "@/lib/blankProject";
import { fundingAssumptionLines } from "@/lib/submission/disclosures";
import { namedShares, ownershipRows } from "@/lib/figureDisclosure";
import { projectFields } from "./ProjectFieldValue";
import { INSTRUMENT_LABEL, asOfLine, eur, pct, type InvestorGradeBundle } from "@/data/investorGrade";
import { Absent, Dl, DlRow, Grid2, Reads, RecordCard, Src } from "./record";

const quarter = (date: string | null | undefined) => {
  if (!date) return null;
  const parsed = new Date(date);
  return Number.isNaN(parsed.valueOf()) ? date : `Q${Math.floor(parsed.getUTCMonth() / 3) + 1} ${parsed.getUTCFullYear()}`;
};

/** The offer and the developer's return expectations, side by side, then the platform fee. */
const TransactionTab = ({ grade, project, asOf }: { grade: InvestorGradeBundle; project: ProjectDetail; asOf?: string | null }) => {
  const t = grade.transaction;
  const answers = project.submission?.answers ?? {};
  const baseCase = grade.cases.find((c) => c.name === "base");
  const downCase = grade.cases.find((c) => c.name === "downside");
  const { cell, read } = projectFields(project);
  const list = (rows: { name: string; share: number }[]) => rows.length ? rows.map((row) => `${row.name} ${row.share}%`).join(", ") : null;
  const assumptions = fundingAssumptionLines(project.submission ?? null);
  const exit = [t?.exit_routes?.length ? t.exit_routes.join("; ") : null, t?.expected_hold_years != null ? `expected hold ${t.expected_hold_years} years` : null].filter(Boolean).join(", ") || null;

  return <div className="grid gap-4">
    <Grid2>
      <RecordCard title="The offer">
        <Reads className="mb-4" items={[
          read("Equity sought", "project_transaction.equity_sought", t?.equity_sought ? eur(t.equity_sought) : null),
          read("Min ticket", "project_transaction.min_ticket", eur(t?.min_ticket)),
          read("Stake offered", "stage.stake", pct(t?.stake_offered_pct, 0) ?? (answers["stake"] ? `${answers["stake"]}%` : null)),
          read("Target close", "stage.targetClose", quarter(grade.process?.target_close) ?? answers["targetClose"] ?? answers["operationalClose"] ?? answers["indicativeClose"]),
        ]} />
        <Dl>
          <DlRow label="Instrument">{cell("project_transaction.instrument", t?.instrument ? INSTRUMENT_LABEL[t.instrument] ?? t.instrument : answers["instruments"])}</DlRow>
          <DlRow label="Pre-money equity">{cell("project_transaction.pre_money_equity", eur(t?.pre_money_equity))}</DlRow>
          <DlRow label="Sponsor cash" sub={t?.sponsor_cash_funded != null ? "Cash the sponsor has already funded" : undefined}>{cell("project_transaction.sponsor_cash_funded", eur(t?.sponsor_cash_funded))}</DlRow>
          <DlRow label="Use of proceeds">{cell("project_transaction.use_of_proceeds", list(namedShares(t?.use_of_proceeds, "use")))}</DlRow>
          <DlRow label="Drawdown">{cell("project_transaction.drawdown_tranches", list(namedShares(t?.drawdown_tranches, "tranche")))}</DlRow>
          <DlRow label="Post-money ownership">{cell("project_transaction.post_money_ownership", list(ownershipRows(t?.post_money_ownership)))}</DlRow>
          {t?.club_max_participants != null && <DlRow label="Club size">Up to {t.club_max_participants} participants</DlRow>}
        </Dl>
        <Src><b>Developer-stated.</b> {asOfLine("Transaction terms", t?.as_of ?? asOf)}.</Src>
      </RecordCard>
      <RecordCard title="Return expectations">
        <Dl>
          <DlRow label="Base equity IRR" sub={assumptions.length ? assumptions.join(" ") : "Base case, at underwriting"}>{cell(baseCase?.equity_irr_pct != null ? "project_case.base.equity_irr_pct" : "project_transaction.target_equity_irr_pct", pct(baseCase?.equity_irr_pct ?? t?.target_equity_irr_pct))}</DlRow>
          <DlRow label="Downside equity IRR" sub="Downside case, at underwriting">{cell(downCase?.equity_irr_pct != null ? "project_case.downside.equity_irr_pct" : "project_transaction.downside_equity_irr_pct", pct(downCase?.equity_irr_pct ?? t?.downside_equity_irr_pct))}</DlRow>
          <DlRow label="Target cash yield" sub="Base case">{cell("stage.cashYield", answers["cashYield"] ? `${answers["cashYield"]}%` : null)}</DlRow>
          <DlRow label="Basis">{cell("stage.returnBasis", answers["returnBasis"])}</DlRow>
          <DlRow label="Simple payback" sub="Computed, undiscounted, on total capex">{project.paybackPeriod ?? <Absent>Not computed: an input is missing</Absent>}</DlRow>
          <DlRow label="Exit assumption">{cell("project_transaction.exit_routes", exit)}</DlRow>
        </Dl>
        <Src>Figures are the developer's and each return carries its case label. DHC Market does not verify them, model them or form a view on them.</Src>
      </RecordCard>
    </Grid2>
    <RecordCard title="Platform fee"><p className="text-[13px] text-muted-foreground">{FEE_SENTENCE}</p></RecordCard>
  </div>;
};

export default TransactionTab;
