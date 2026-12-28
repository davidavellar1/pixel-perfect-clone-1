import type { ReactNode } from "react";
import { ProjectDetail } from "@/lib/blankProject";
import { namedShares, ownershipRows } from "@/lib/figureDisclosure";
import { asOfLine, eur, pct, emptyInvestorGrade, type InvestorGradeBundle } from "@/data/investorGrade";
import { paymentModelValue } from "@/lib/assetCondition";
import { generationClass, projectMetrics } from "@/lib/benchmarks";
import { parseMix } from "@/lib/carbon";
import { liquidityValues } from "@/lib/liquidity";
import OfftakeLadderBar from "@/components/project/OfftakeLadderBar";
import TransactionTab from "@/components/project/TransactionTab";
import ConstructionPackageSection from "@/components/project/ConstructionPackageSection";
import { CasesSection, MarginNote, MarginRows } from "@/components/project/FinancialGradeSections";
import ProjectDocuments from "@/components/project/ProjectDocuments";
import ProjectQA from "@/components/project/ProjectQA";
import { ProjectFieldValue, projectFields } from "./ProjectFieldValue";
import StructureBoxes from "./StructureBoxes";
import { AssetConditionCard } from "./PaymentAndCondition";
import CarbonCharts from "./CarbonCharts";
import BenchmarkPanel from "./BenchmarkPanel";
import CountryProfilePanel from "@/components/country/CountryProfilePanel";
import ProjectTimeline from "./ProjectTimeline";
import CapitalStack, { CapitalSources } from "./CapitalStack";
import ProjectPublicFunding from "./ProjectPublicFunding";
import ResponseRecord from "./ResponseRecord";
import { CountryComparison, LockInSection } from "./LockInSection";
import DnshSection from "./DnshSection";
import { Absent, BarRow, Bars, Caption, Dl, DlRow, Grid2, Key, Legend, Pill, Reads, RecordCard, Seg, Src, seriesClass, type Read } from "./record";

export type DataRoomStatus = "none" | "pending" | "approved";

export interface AsOfDates {
  financial?: string | null;
  technical?: string | null;
  regulatory?: string | null;
}

interface ProjectTabContentProps {
  project: ProjectDetail;
  activeTab: string;
  numericCapex?: number | null;
  granted?: boolean;
  projectId?: string;
  dataRoomStatus?: DataRoomStatus;
  grade?: InvestorGradeBundle;
  asOf?: AsOfDates;
  breakeven?: { dscr1x: number | null; irrZero: number | null; dsraMonths?: number | null };
  isOwner?: boolean;
  userId?: string | null;
  /** Extra cards for the Summary side column, supplied by the page. */
  aside?: ReactNode;
}

const LOCKED = "Opens when the developer accepts your request.";
const isCountryCode = (value: string) => /^[A-Za-z]{2}$/.test(value.trim());

const ProjectTabContent = ({ project, numericCapex = null, granted = false, activeTab, projectId, dataRoomStatus = "none", grade = emptyInvestorGrade, asOf = {}, breakeven = { dscr1x: null, irrZero: null }, isOwner = false, userId = null, aside }: ProjectTabContentProps) => {
  if (!granted && !isOwner && activeTab !== "Summary") return <p className="text-[12.5px] text-muted-foreground">{LOCKED}</p>;
  if (activeTab === "Summary") return <SummaryTab project={project} grade={grade} numericCapex={numericCapex} granted={granted} asOf={asOf.financial} projectId={projectId} aside={aside} />;
  if (activeTab === "Transaction") return <TransactionTab grade={grade} project={project} asOf={asOf.financial} />;
  if (activeTab === "Technical") return <TechnicalTab project={project} grade={grade} asOf={asOf.technical} />;
  if (activeTab === "Financial") return <FinancialTab project={project} numericCapex={numericCapex} grade={grade} asOf={asOf.financial} breakeven={{ ...breakeven, contracted: grade.ladder?.contracted_count ?? null }} />;
  if (activeTab === "Sustainability") return <SustainabilityTab project={project} asOf={asOf.technical} />;
  if (activeTab === "Structure") return <StructureTab project={project} grade={grade} asOf={asOf.regulatory} />;
  if (activeTab === "Documents") return projectId ? <ProjectDocuments projectId={projectId} dataRoomStatus={dataRoomStatus} /> : <RecordCard title="Document index"><Absent>The developer has not published documents for this listing.</Absent></RecordCard>;
  if (activeTab === "Q&A") return <ProjectQA projectId={projectId} userId={userId} isOwner={isOwner} />;
  return null;
};

const quarter = (date: string | null | undefined) => {
  if (!date) return null;
  const parsed = new Date(date);
  return Number.isNaN(parsed.valueOf()) ? date : `Q${Math.floor(parsed.getUTCMonth() / 3) + 1} ${parsed.getUTCFullYear()}`;
};

/* --- Summary --- */
function SummaryTab({ project, grade, numericCapex, granted, asOf, projectId, aside }: { project: ProjectDetail; grade: InvestorGradeBundle; numericCapex: number | null; granted: boolean; asOf?: string | null; projectId?: string | undefined; aside?: ReactNode }) {
  const { read } = projectFields(project);
  const answers = project.submission?.answers ?? {};
  const funding = project.publicFunding ?? [];
  const hasFunding = granted && funding.length > 0;
  const awarded = (status: string) => /award|commit|grant/i.test(status);
  // Before acceptance only the banded teaser values exist; a value the teaser does not carry is left out.
  const reads: Read[] = granted ? [
    read("Capacity", "stage.capacity", project.capacity),
    read("Capex", "stage.capex", project.capex),
    read("Equity sought", "project_transaction.equity_sought", grade.transaction?.equity_sought ? eur(grade.transaction.equity_sought) : project.equityRequired),
    read("Min ticket", "project_transaction.min_ticket", eur(grade.transaction?.min_ticket) ?? project.minTicket),
    read("Target close", "stage.targetClose", quarter(grade.process?.target_close) ?? answers["targetClose"] ?? answers["operationalClose"] ?? answers["indicativeClose"]),
    read("Contract term", "financial_summary.concession_term_years", project.concessionTerm),
  ] : [
    { label: "Capacity", value: project.capacity }, { label: "Capex", value: project.capex },
    { label: "Equity sought", value: project.equityRequired }, { label: "Min ticket", value: project.minTicket },
  ].filter((item) => Boolean(item.value));
  return <div className="grid gap-4">
    <ProjectTimeline project={project} granted={granted} />
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
      <div className="grid min-w-0 gap-4">
        <RecordCard>
          {project.summary.trim() && <p className="whitespace-pre-line text-[14.5px] leading-[1.6]">{project.summary}</p>}
          {project.summaryExtended && project.summaryExtended.trim() !== project.summary.trim() && <p className="mt-3 whitespace-pre-line text-[13px] leading-[1.6] text-muted-foreground">{project.summaryExtended}</p>}
          {reads.length > 0 && <Reads items={reads} className={project.summary.trim() ? "mt-[17px] border-t border-border pt-[15px]" : ""} />}
          <Src><b>Developer-stated.</b> {granted ? `${asOfLine("Financial information", asOf)}.` : "Shown in bands until the developer accepts your request."}</Src>
        </RecordCard>
        {granted && (project.capitalStack?.length ?? 0) > 0 ? <CapitalStack project={project} numericCapex={numericCapex} asOf={asOf} /> :
          <RecordCard title="Capital stack against capex"><Absent>{granted ? <ProjectFieldValue fieldKey="capital.label" stage={project.stage} askedFields={project.askedFields} /> : LOCKED}</Absent></RecordCard>}
        <OfftakeLadderBar ladder={granted ? grade.ladder : null} locked={!granted} />
      </div>
      <div className="grid min-w-0 gap-4">
        {isCountryCode(project.country) && <CountryProfilePanel code={project.country} linkToCountry compact record />}
        <RecordCard title="Public funding" pill={hasFunding && funding.length === 1 && funding[0]?.status ? <Pill tone={awarded(funding[0].status) ? "ok" : "warn"} className="first-letter:uppercase">{funding[0].status}</Pill> : undefined} bodyClassName="pt-3">
          {hasFunding ? <ProjectPublicFunding project={project} /> : <Absent>{granted ? <ProjectFieldValue fieldKey="funding.programme" stage={project.stage} askedFields={project.askedFields} {...(answers["fundingPlan"] === "none" ? { reason: "not_applicable" as const } : {})} /> : LOCKED}</Absent>}
        </RecordCard>
        <RecordCard title="Developer response record" bodyClassName="pt-3">
          {granted && projectId ? <><ResponseRecord projectId={projectId} /><Src><b>Computed</b> from platform activity on this project, not self-reported. Counts only.</Src></> : <Absent>{LOCKED}</Absent>}
        </RecordCard>
        {aside}
      </div>
    </div>
  </div>;
}

/* --- Technical --- */
function TechnicalTab({ project, grade, asOf }: { project: ProjectDetail; grade: InvestorGradeBundle; asOf?: string | null }) {
  const { read, cell } = projectFields(project);
  const answers = project.submission?.answers ?? {};
  const metrics = projectMetrics(project.submission);
  const cls = generationClass(metrics.supply_temperature_c);
  const heat = answers["designHeat"] || answers["existingHeat"];
  const tableMix = (project.energyMix ?? []).map((item) => ({ source: item.source, share: item.percentage }));
  const mix = tableMix.length ? tableMix : parseMix(project.submission?.rows["designMix"]);
  const parts = mix.map((item, index) => ({ label: item.source, share: item.share, value: `${item.share}%`, fill: seriesClass(index) }));
  const temps = metrics.supply_temperature_c !== null ? `${metrics.supply_temperature_c}${metrics.return_temperature_c !== null ? `/${metrics.return_temperature_c}` : ""} \u00b0C` : null;
  return <div className="grid gap-4">
    <Grid2>
      <RecordCard title="Network and supply">
        <Reads className="mb-4" items={[
          read("Capacity", "stage.capacity", project.capacity),
          read(metrics.return_temperature_c !== null ? "Flow / return" : "Flow temperature", "stage.designSupply", temps),
          read("Heat density", "stage.networkLength", metrics.linear_heat_density_mwh_m !== null ? `${metrics.linear_heat_density_mwh_m.toFixed(1)} MWh/m` : null),
          read("Network length", "stage.networkLength", answers["networkLength"] ? `${answers["networkLength"]} km` : null),
          read("Distribution loss", "stage.existingLoss", metrics.network_loss_pct !== null ? `${metrics.network_loss_pct}%` : null),
          read("Generation", "stage.designSupply", cls),
        ]} />
        <Dl>
          {project.technologyCards.length === 0 ? <DlRow label="Technology and heat source">{cell("technology_card.title", null)}</DlRow> :
            project.technologyCards.map((card) => <DlRow key={card.title} label={card.title}>{card.description}</DlRow>)}
          {(project.operatingParameters ?? []).map((param, index) => <DlRow key={`${param.parameter}-${index}`} label={param.parameter}>{param.value}</DlRow>)}
          {(heat || !(project.operatingParameters ?? []).some((param) => /annual heat output/i.test(param.parameter))) && <DlRow label="Annual heat output" sub={heat ? "Used by linear heat density and by the emissions baseline" : undefined}>{cell("stage.designHeat", heat ? `${heat} GWh a year` : null)}</DlRow>}
        </Dl>
        <Src><b>Developer-stated.</b> {asOfLine("Technical information", asOf)}. Heat density is computed from the stated annual output and network length; generation class follows from the stated supply temperature.</Src>
      </RecordCard>
      <RecordCard title="Design energy mix">
        {parts.length ? <>
          <Seg tall parts={parts} label={`Design energy mix: ${parts.map((part) => `${part.label} ${part.share}%`).join(", ")}`} />
          <Legend parts={parts} />
        </> : <p>{cell("stage.designMix", null)}</p>}
        <Dl className="mt-4">
          {(project.sustainabilityMetrics ?? []).map((metric) => <DlRow key={metric.label} label={metric.label}>{metric.value}</DlRow>)}
          <DlRow label="EED Art. 26 efficient" sub={answers["eed"] ? "Stated by the developer, not assessed by DHC Market" : undefined}>{cell("stage.eed", answers["eed"])}</DlRow>
        </Dl>
        <Src><b>Developer-stated</b> mix, as shares of heat delivered.</Src>
      </RecordCard>
    </Grid2>
    <AssetConditionCard project={project} asOf={asOf} />
    <ConstructionPackageSection construction={grade.construction} project={project} asOf={asOf} />
  </div>;
}

/* --- Financial --- */
function Dimension({ pill, figure, label, children }: { pill: ReactNode; figure: { text: string; absent: boolean }; label: string; children: ReactNode }) {
  return <section className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-card">
    <div className="mb-[11px] flex gap-1.5">{pill}</div>
    {figure.absent ? <Absent>{figure.text}</Absent> : <b className="block font-display text-[29px] font-semibold leading-none tracking-[-.035em] tabular-nums">{figure.text}</b>}
    <span className="mt-[5px] block text-[11px] text-muted-foreground">{label}</span>
    <Dl className="mt-[13px] border-t border-border pt-1">{children}</Dl>
  </section>;
}

function FinancialTab({ project, grade, asOf, breakeven, numericCapex }: {
  project: ProjectDetail; numericCapex: number | null; grade: InvestorGradeBundle; asOf?: string | null;
  breakeven: { dscr1x: number | null; irrZero: number | null; contracted: number | null; dsraMonths?: number | null };
}) {
  const { field, cell, stage } = projectFields(project);
  const answers = project.submission?.answers ?? {};
  const t = grade.transaction;
  const baseCase = grade.cases.find((c) => c.name === "base");
  const downCase = grade.cases.find((c) => c.name === "downside");
  const [minDscr, reserve] = liquidityValues({ stage: project.stage, askedFields: project.askedFields, baseMinDscr: baseCase?.min_dscr ?? null, dsraMonths: breakeven.dsraMonths ?? null });
  const exit = [t?.exit_routes?.length ? t.exit_routes.join("; ") : null, t?.expected_hold_years != null ? `expected hold ${t.expected_hold_years} years` : null].filter(Boolean).join(", ") || null;
  const pending = (project.publicFunding ?? []).filter((fund) => !/award|commit|grant/i.test(fund.status));
  const uses = namedShares(t?.use_of_proceeds, "use");
  const streams = project.revenueStreams ?? [];
  const streamParts = streams.map((stream, index) => ({ label: [stream.stream, stream.structure, stream.counterparty].filter(Boolean).join(" \u00b7 "), share: stream.share ?? 0, value: stream.percentRevenue || undefined, fill: seriesClass(index) }));
  const payment = paymentModelValue({ stage, askedFields: project.askedFields, value: project.paymentModel });
  const debtAmount = Number(answers["debtAmount"]);
  return <div className="grid gap-4">
    <div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Dimension pill={<Pill tone="accent">Return</Pill>} label="Base equity IRR, developer-stated (base case)"
          figure={field(baseCase?.equity_irr_pct != null ? "project_case.base.equity_irr_pct" : "project_transaction.target_equity_irr_pct", pct(baseCase?.equity_irr_pct ?? t?.target_equity_irr_pct))}>
          <DlRow dense label="Target cash yield (base case)">{cell("stage.cashYield", answers["cashYield"] ? `${answers["cashYield"]}%` : null)}</DlRow>
          <DlRow dense label="Return on equity">{cell("stage.returnOnEquity", null)}</DlRow>
          <DlRow dense label="Downside IRR (downside case)">{cell(downCase?.equity_irr_pct != null ? "project_case.downside.equity_irr_pct" : "project_transaction.downside_equity_irr_pct", pct(downCase?.equity_irr_pct ?? t?.downside_equity_irr_pct))}</DlRow>
          <DlRow dense label="Simple payback">{project.paybackPeriod ?? <Absent>Not computed: an input is missing</Absent>}</DlRow>
        </Dimension>
        <Dimension pill={<Pill tone="warn">Risk</Pill>} label="Gearing, debt over debt plus equity" figure={field("stage.gearing", null)}>
          <DlRow dense label="Debt amount">{cell("stage.debtAmount", answers["debtAmount"]?.trim() && Number.isFinite(debtAmount) ? eur(debtAmount) : null)}</DlRow>
          <DlRow dense label="Debt tenor">{cell("stage.debtTenor", answers["debtTenor"] ? `${answers["debtTenor"]} years` : null)}</DlRow>
          <DlRow dense label="Debt status">{cell("stage.debtStatus", answers["debtStatus"])}</DlRow>
          <DlRow dense label="Public funding not yet awarded">{pending.length ? pending.map((fund) => [fund.amount, fund.status].filter(Boolean).join(", ")).join("; ") : (project.publicFunding ?? []).length ? "None" : cell("funding.programme", null)}</DlRow>
          <DlRow dense label="Capex at risk">{cell("stage.capexAtRisk", null)}</DlRow>
        </Dimension>
        <Dimension pill={<Pill tone="accent">Liquidity</Pill>} label="Minimum DSCR, developer-stated (base case)" figure={{ text: minDscr?.text ?? "", absent: minDscr?.absent ?? true }}>
          <DlRow dense label="Reserve account">{reserve?.absent ? <Absent>{reserve.text}</Absent> : reserve?.text}</DlRow>
          <DlRow dense label="First positive cash year">{cell("stage.firstPositiveCashYear", null)}</DlRow>
          {project.firstRevenue && <DlRow dense label="First revenue year">{project.firstRevenue}</DlRow>}
          <DlRow dense label="Exit assumption">{cell("project_transaction.exit_routes", exit)}</DlRow>
        </Dimension>
      </div>
      <Src className="mt-3">Return, risk and liquidity, read in that order. <b>Developer-stated.</b> {asOfLine("Financial information", asOf)}. Every return and cover figure carries its case label.</Src>
    </div>

    <Grid2>
      <RecordCard title="Where the money comes from, and where it goes">
        {(project.capitalStack?.length ?? 0) > 0 ? <CapitalSources project={project} numericCapex={numericCapex} /> : <><Caption className="mb-[9px]">Sources</Caption><p>{cell("capital.label", null)}</p></>}
        <Caption className="mb-[9px] mt-4">Uses</Caption>
        {uses.length ? <Bars tight>{uses.map((use) => <BarRow key={use.name} label={use.name} value={`${use.share}%`} share={use.share} />)}</Bars> : <p>{cell("project_transaction.use_of_proceeds", null)}</p>}
        <Src><b>Developer-stated.</b> Sources are capital stack lines as shares of total capex. Uses are the stated use of the proceeds of this raise.</Src>
      </RecordCard>
      <RecordCard title="Revenue, and who sets it">
        {streams.length > 0 && <>
          {streamParts.some((part) => part.share > 0) && <div className="mb-3"><Seg parts={streamParts} label={`Revenue by stream: ${streamParts.map((part) => `${part.label} ${part.value ?? ""}`).join(", ")}`} /></div>}
          <Key parts={streamParts} />
        </>}
        <Dl className={streams.length ? "mt-3.5" : ""}>
          <DlRow label="Payment model" sub={payment.explanation ?? undefined}>{payment.absent ? <Absent>{payment.text}</Absent> : payment.text}</DlRow>
          {answers["revenueModel"] && <DlRow label="Revenue model">{answers["revenueModel"]}</DlRow>}
          {answers["regulated"] && <DlRow label="Price regulated or capped">{answers["regulated"] === "yes" ? "Yes" : answers["regulated"] === "no" ? "No" : answers["regulated"]}</DlRow>}
          {answers["tariff"] && <DlRow label="Current heat price or tariff">EUR {answers["tariff"]} per MWh</DlRow>}
          <MarginRows margin={grade.margin} project={project} />
        </Dl>
        <MarginNote margin={grade.margin} />
        <Src><b>Developer-stated.</b> The payment model is asked from feasibility. It says who pays, and so who carries demand risk.</Src>
      </RecordCard>
    </Grid2>

    <CasesSection cases={grade.cases} project={project} breakeven={breakeven} />

    {project.risks && project.risks.length > 0 && <RecordCard title="Risks the developer names">
      <Dl>{project.risks.map((risk) => <DlRow key={risk.title} label={risk.title}>{risk.description}</DlRow>)}</Dl>
      <Src><b>Developer-stated.</b> No severity is collected or shown.</Src>
    </RecordCard>}

    <BenchmarkPanel document={project.submission} />
  </div>;
}

/* --- Structure --- */
function StructureTab({ project, grade, asOf }: { project: ProjectDetail; grade: InvestorGradeBundle; asOf?: string | null }) {
  const owners = ownershipRows(grade.transaction?.post_money_ownership);
  const date = grade.transaction?.as_of ?? asOf;
  const ownerParts = owners.map((owner, index) => ({ label: owner.name, share: owner.share, value: `${owner.share}%`, fill: seriesClass(index) }));
  return <div className="grid gap-4">
    <StructureBoxes document={project.submission} stage={project.submission?.stage || project.stage} />
    <LockInSection project={project} asOf={asOf} />
    {owners.length > 0 && <RecordCard title="Ownership after the transaction">
      <Seg tall parts={ownerParts} label={`Developer-stated ownership shares: ${owners.map((owner) => `${owner.name} ${owner.share}%`).join(", ")}`} />
      <Key parts={ownerParts} />
      <Src><b>Developer-stated.</b>{date ? ` ${asOfLine("Ownership", date)}.` : ""}</Src>
    </RecordCard>}
    <Grid2>
      {isCountryCode(project.country) && <CountryProfilePanel code={project.country} linkToCountry record />}
      <CountryComparison country={project.country} />
    </Grid2>
  </div>;
}

/* --- Sustainability --- */
function SustainabilityTab({ project, asOf }: { project: ProjectDetail; asOf?: string | null }) {
  const stated: Read[] = [
    ...(project.sustainabilityMetrics ?? []).map((metric) => ({ label: metric.label, value: metric.value })),
    ...(project.co2Detail ? [{ label: "tCO2e avoided a year", value: project.co2Detail.tonnes.toLocaleString("en-GB") }] : []),
  ];
  return <div className="grid gap-4">
    <CarbonCharts document={project.submission} country={project.country} />
    <DnshSection project={project} />
    {(stated.length > 0 || project.euTaxonomy) && <RecordCard title="Developer-stated sustainability figures">
      {stated.length > 0 && <Reads items={stated} />}
      {project.euTaxonomy && <p className={`${stated.length ? "mt-3.5 " : ""}text-[13px]`}>EU Taxonomy activity 4.15, district heating and cooling distribution.</p>}
      <Src><b>Developer-stated</b>, not the computed figures above.{asOf ? ` ${asOfLine("Sustainability information", asOf)}.` : ""}</Src>
    </RecordCard>}
  </div>;
}

export default ProjectTabContent;
