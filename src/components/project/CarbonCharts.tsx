import type { SubmissionDocument } from "@/lib/submission/stageSchema";
import { annualCarbon, carbonMissingInputs, parseMix } from "@/lib/carbon";
import { countryFactor } from "@/lib/countryProfile";
import { useCountryProfile } from "@/hooks/useCountryProfile";
import { Absent, Caption, Grid2, Legend, RecordCard, Seg, Src, seriesClass } from "./record";

const tonnes = (value: number) => Math.round(value).toLocaleString("en-GB");
const BAR_MAX = 120;

/** Annual emissions: baseline against project as two columns, and where the residual sits by source. */
export default function CarbonCharts({ document, country }: { document: SubmissionDocument | null | undefined; country: string }) {
  const { row, loading } = useCountryProfile(country);
  const stated = Number(document?.answers["designHeat"] || document?.answers["existingHeat"] || NaN);
  const output = Number.isFinite(stated) ? stated : null;
  const mix = parseMix(document?.rows["designMix"]);
  const factors = { gridKgPerMwh: countryFactor(row, "grid_emission_factor_kg_mwh"), counterfactualKgPerMwh: countryFactor(row, "counterfactual_emission_factor_kg_mwh") };
  const result = annualCarbon(output, mix, factors);
  if (loading) return null;
  if (result.kind === "absence") {
    const missing = carbonMissingInputs(output, mix, factors);
    return <RecordCard title="Emissions, baseline against project">
      <Absent>Not computed for this project.{missing.length ? ` Missing: ${missing.join("; ")}.` : ""}</Absent>
      <Src>Shown when the stated annual heat output, the design energy mix and sourced country emission factors for every source in the mix all exist. No default factor is ever used.</Src>
    </RecordCard>;
  }
  const figures = result.value;
  const top = Math.max(figures.baselineTonnes, figures.projectTonnes) || 1;
  const columns = [
    { label: "Baseline", value: figures.baselineTonnes, fill: "bg-warning" },
    { label: "After project", value: figures.projectTonnes, fill: "bg-success" },
  ];
  const heat = figures.bySource.map((item, index) => ({ label: item.source, share: item.heatShare, fill: seriesClass(index) }));
  const residual = figures.bySource.map((item, index) => ({ label: item.source, share: item.emissionsShare, fill: seriesClass(index) }));
  return <Grid2>
    <RecordCard title="Emissions, baseline against project">
      <div className="grid max-w-[300px] grid-cols-2 items-end gap-3" role="img" aria-label={`Baseline ${tonnes(figures.baselineTonnes)} tonnes CO2e a year, after project ${tonnes(figures.projectTonnes)} tonnes CO2e a year`}>
        {columns.map((column) => <div key={column.label} className="text-center">
          <div className="mb-[5px] font-display text-[15px] font-semibold tabular-nums">{tonnes(column.value)}</div>
          <div className={`rounded-t-[7px] ${column.fill}`} style={{ height: `${Math.max(2, column.value / top * BAR_MAX)}px` }} />
          <div className="mt-[7px] text-[11px] text-muted-foreground">{column.label}<br />tCO2e / year</div>
        </div>)}
      </div>
      <p className="mt-3.5 text-[13px]"><b className="font-semibold">{tonnes(figures.reductionTonnes)} tCO2e avoided a year</b>{figures.baselineTonnes > 0 ? `, ${(figures.reductionTonnes / figures.baselineTonnes * 100).toFixed(0)}% below the baseline.` : "."}</p>
      <Src><b>Computed</b> from the developer-stated output of {figures.inputs.outputGwh} GWh a year and the design mix. Baseline at the country counterfactual heat factor of {factors.counterfactualKgPerMwh} kg CO2e/MWh{factors.gridKgPerMwh !== null ? `, electricity at the grid factor of ${factors.gridKgPerMwh} kg CO2e/MWh` : ""}, both from the DHC Market country library (see Structure). No lifetime figure is computed.</Src>
    </RecordCard>
    <RecordCard title="Where the residual emissions sit">
      <Caption className="mb-1.5">Share of heat delivered</Caption>
      <Seg tall parts={heat} label={figures.bySource.map((item) => `${item.source}: ${item.heatShare.toFixed(0)}% of heat`).join("; ")} />
      <Caption className="mb-1.5 mt-3.5">Share of remaining emissions</Caption>
      <Seg tall parts={residual} label={figures.bySource.map((item) => `${item.source}: ${item.emissionsShare.toFixed(0)}% of remaining emissions`).join("; ")} />
      <Legend parts={figures.bySource.map((item, index) => ({ label: item.source, share: item.heatShare, fill: seriesClass(index), value: `${item.heatShare.toFixed(0)}% of heat, ${item.emissionsShare.toFixed(0)}% of residual` }))} />
      <Src><b>Computed</b> from the same inputs. Shares are of the project's own remaining emissions, by source in the design mix.</Src>
    </RecordCard>
  </Grid2>;
}
