import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { SubmissionDocument } from "@/lib/submission/stageSchema";
import { BENCHMARK_METRICS, benchmarkText, generationClass, projectMetrics, type BenchmarkRow } from "@/lib/benchmarks";
import { absenceCopy } from "@/lib/projectAbsence";
import { Absent, Pill, RecordCard, Src } from "./record";

/**
 * Each project figure beside the sourced benchmark for its own generation class: the benchmark
 * range is the shaded band, the marker is this project. No verdict: the reader compares.
 */
export default function BenchmarkPanel({ document }: { document: SubmissionDocument | null | undefined }) {
  const metrics = projectMetrics(document);
  const cls = generationClass(metrics.supply_temperature_c);
  const [rows, setRows] = useState<BenchmarkRow[] | null>(null);
  useEffect(() => {
    setRows(null);
    if (!cls) return;
    let active = true;
    void supabase.from("benchmark").select("*").eq("generation_class", cls).then(({ data }) => { if (active) setRows(data ?? []); });
    return () => { active = false; };
  }, [cls]);
  const shown = BENCHMARK_METRICS.filter(({ metric }) => metrics[metric] !== null);
  return <RecordCard title="Against comparable projects" pill={<Pill tone="accent">Platform library</Pill>}>
    {!shown.length ? <Absent>{absenceCopy({ kind: "absence", reason: "not_provided" }, "")}: no developer-stated figure that the library benchmarks is recorded on this project.</Absent> : <div className="grid gap-[11px]">
      {shown.map(({ metric, label, unit }) => {
        const benchmark = rows?.find((row) => row.metric === metric) ?? null;
        const value = metrics[metric] ?? 0;
        const band = benchmark && benchmark.low !== null && benchmark.high !== null ? { low: benchmark.low, high: benchmark.high } : null;
        const max = Math.max(value, band?.high ?? 0) * 1.15 || 1;
        const at = (v: number) => `${Math.max(0, Math.min(100, v / max * 100))}%`;
        return <div key={metric}>
          <div className="mb-[5px] flex justify-between gap-3 text-[12.5px]"><span>{label}{cls ? `, ${cls} networks` : ""}</span><b className="shrink-0 font-display font-semibold tabular-nums">{`${Number(value.toFixed(metric === "capex_per_mw_eur" ? 0 : 1)).toLocaleString("en-GB")} ${unit}`}</b></div>
          <div className="relative h-[9px] rounded-[5px] bg-border" role="img" aria-label={band ? `${label}: this project ${value.toFixed(1)} ${unit}, benchmark range ${band.low} to ${band.high} ${unit}` : `${label}: this project ${value.toFixed(1)} ${unit}, no benchmark range`}>
            {band && <span className="absolute inset-y-0 bg-primary/30" style={{ left: at(band.low), width: `calc(${at(band.high)} - ${at(band.low)})` }} />}
            <span className="absolute -top-1 h-[17px] w-[3px] -translate-x-1/2 rounded-sm bg-foreground" style={{ left: at(value) }} />
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground">{!cls ? absenceCopy({ kind: "absence", reason: "not_applicable" }, "") : rows === null ? "Loading..." : benchmark ? <>
            Benchmark {benchmarkText(benchmark)} {"\u00b7"} <a href={benchmark.source} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">{benchmark.source_title}</a>, data year {benchmark.data_year}, {benchmark.confidence} confidence
          </> : `Benchmark: ${absenceCopy({ kind: "absence", reason: "not_provided" }, "")}`}</p>
        </div>;
      })}
    </div>}
    <Src>{cls ? `Compared within ${cls} networks, the class set by the stated supply temperature.` : "No supply temperature is stated, so no generation class and no benchmark applies."} Project figures are developer-stated; ranges are from the DHC Market library. The library does not record lifecycle stage, so benchmarks are not split by stage. The shaded band is the benchmark range and the marker is this project. The comparison is shown, never graded.</Src>
  </RecordCard>;
}
