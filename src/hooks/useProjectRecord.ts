import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { ProjectDetail } from "@/lib/blankProject";
import { firstRevenueYear, fundingProgress, paybackFromDocument } from "@/lib/projectComputes";
import { parseDocument } from "@/lib/submission/serializer";

/**
 * Loads the live database detail for a project (financial, technical, sustainability
 * and structure figures) and shapes it into the same fields the detail tabs render.
 * Only fields the database actually carries are returned, so anything missing keeps
 * falling back to the static content.
 */

const STACK_COLORS = [
  "var(--primary)",
  "hsl(152 69% 40%)",
  "hsl(271 60% 60%)",
  "hsl(271 40% 75%)",
  "hsl(199 89% 48%)",
];

function money(value: number | null | undefined): string | undefined {
  if (value === null || value === undefined) return undefined;
  const n = Number(value);
  if (!Number.isFinite(n) || n === 0) return undefined;
  if (n >= 1_000_000_000) return `€${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `€${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  return `€${Math.round(n).toLocaleString()}`;
}

function pct(value: number | null | undefined): string | undefined {
  if (value === null || value === undefined) return undefined;
  return `${Number(value).toFixed(1)}%`;
}


function clean<T extends object>(input: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined && value !== null && !(Array.isArray(value) && value.length === 0)) {
      out[key] = value;
    }
  }
  return out as Partial<T>;
}

export function useProjectRecord(projectId: string | undefined) {
  const [result, setResult] = useState<{ id: string; overrides: Partial<ProjectDetail>; numericCapex: number | null; breakeven: { dscr1x: number | null; irrZero: number | null; dsraMonths: number | null } } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!projectId) {
      setResult(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);

    (async () => {
      const [
        financialRes,
        sustainabilityRes,
        milestonesRes,
        risksRes,
        advisorsRes,
        techCardsRes,
        energyMixRes,
        operatingRes,
        submissionRes,
      ] = await Promise.all([
        supabase.from("financial_summary").select("*").eq("project_id", projectId).maybeSingle(),
        supabase.from("sustainability_profile").select("*").eq("project_id", projectId).maybeSingle(),
        supabase.from("milestone").select("*").eq("project_id", projectId).order("sort_order"),
        supabase.from("risk").select("*").eq("project_id", projectId),
        supabase
          .from("project_advisor")
          .select("role, advisor:advisor_id(name, label)")
          .eq("project_id", projectId),
        supabase
          .from("technology_card")
          .select("title, description")
          .eq("project_id", projectId)
          .order("sort_order"),
        supabase
          .from("energy_mix_item")
          .select("source, share_pct")
          .eq("project_id", projectId)
          .order("sort_order"),
        supabase
          .from("operating_parameter")
          .select("parameter, value")
          .eq("project_id", projectId)
          .order("sort_order"),
        supabase.from("project").select("submission_published").eq("id", projectId).maybeSingle(),
      ]);

      const financial = financialRes.data;
      const sustainability = sustainabilityRes.data;

      const [stackRes, revenueRes, fundingRes, transactionRes] = await Promise.all([
        financial
          ? supabase.from("capital_stack_item").select("*").eq("financial_summary_id", financial.id).order("sort_order")
          : Promise.resolve({ data: null }),
        financial
          ? supabase.from("revenue_stream").select("*").eq("financial_summary_id", financial.id)
          : Promise.resolve({ data: null }),
        financial
          ? supabase.from("public_funding").select("*").eq("financial_summary_id", financial.id)
          : Promise.resolve({ data: null }),
        supabase.from("project_transaction").select("equity_sought,min_ticket").eq("project_id", projectId).maybeSingle(),
      ]);

      if (cancelled) return;

      // Payback, first revenue and funding progress are computed from recorded inputs
      // (projectComputes.ts); stored copies of these figures are not read.
      const document = parseDocument(submissionRes.data?.submission_published ?? null);
      const payback = paybackFromDocument(financial?.capex, document);
      const firstRevenue = firstRevenueYear(document);
      // Capital-stack lines carry no commitment status yet, so progress stays unknown rather than zero.
      const progress = fundingProgress(financial?.capex, (stackRes.data ?? []).map((item) => ({ amount: item.amount, committed: null })));
      const next: Partial<ProjectDetail> = {
        ...clean({
          capex: money(financial?.capex),
          equityRequired: money(transactionRes.data?.equity_sought),
          minTicket: money(transactionRes.data?.min_ticket),
          paybackPeriod: payback.kind === "value" ? `${payback.value.years.toFixed(1)} years` : undefined,
          fundingRemaining: progress.kind === "value" ? money(progress.value.remaining) : undefined,
          concessionTerm: financial?.concession_term_years ? `${financial.concession_term_years} years` : undefined,
          firstRevenue: firstRevenue.kind === "value" ? `${firstRevenue.value.year} (${firstRevenue.value.source})` : undefined,
          fundingProgress: progress.kind === "value" ? Math.round(progress.value.pct) : undefined,
        }),
      };

      const stack = (stackRes.data ?? []).map((item, index) => ({
        label: item.label,
        percentage: Number(item.share_pct ?? 0),
        amount: money(item.amount) ?? "",
        description: item.provider ?? "",
        color: STACK_COLORS[index % STACK_COLORS.length] ?? STACK_COLORS[0] ?? "",
      }));
      if (stack.length) next.capitalStack = stack;

      const revenue = (revenueRes.data ?? []).map((row) => ({
        stream: row.stream,
        structure: row.structure ?? "",
        percentRevenue: row.pct_of_revenue !== null ? `${Number(row.pct_of_revenue).toFixed(0)}%` : "",
        share: row.pct_of_revenue !== null ? Number(row.pct_of_revenue) : null,
        counterparty: row.counterparty ?? "",
      }));
      if (revenue.length) next.revenueStreams = revenue;

      const funding = (fundingRes.data ?? []).map((row) => ({
        source: row.source,
        amount: money(row.amount) ?? "",
        numericAmount: row.amount,
        status: row.funding_status?.replaceAll("_", " ") ?? row.status ?? "",
      }));
      if (funding.length) next.publicFunding = funding;

      const risks = (risksRes.data ?? []).map((row) => ({
        title: row.category,
        description: [row.description, row.mitigation].filter(Boolean).join(" ") || "",
      }));
      if (risks.length) next.risks = risks;

      const timeline = (milestonesRes.data ?? []).map((row) => ({
        title: row.label,
        status: (row.status === "in_progress" ? "in_progress" : row.status === "completed" ? "completed" : "planned") as
          | "completed"
          | "in_progress"
          | "planned",
        date: row.target_date ? new Date(row.target_date).getFullYear().toString() : "",
        description: row.description ?? "",
      }));
      if (timeline.length) next.timeline = timeline;

      if (sustainability) {
        if (sustainability.renewable_share_pct != null) next.sustainabilityMetrics = [{ label: "Renewable / waste-heat share", value: `${sustainability.renewable_share_pct}%`, context: "Developer-stated" }];
        if (sustainability.co2_tonnes_per_year) {
          next.co2Reduction = `${Number(sustainability.co2_tonnes_per_year).toLocaleString()} tonnes/yr`;
          // No equivalent-cars conversion and no lifetime reduction: no operating life is recorded.
          next.co2Detail = { tonnes: Number(sustainability.co2_tonnes_per_year) };
        }
        next.euTaxonomy = { objective: "District heating and cooling distribution", description: "EU Taxonomy activity 4.15" };
      }

      const advisors = (advisorsRes.data ?? [])
        .map((row) => {
          const linked = row.advisor as { name: string; label: string } | null;
          return linked ? { name: linked.name, role: row.role ?? linked.label } : null;
        })
        .filter((row): row is { name: string; role: string } => row !== null);
      if (advisors.length) next.advisors = advisors;

      const technologyCards = (techCardsRes.data ?? []).map((row) => ({
        title: row.title,
        description: row.description ?? "",
      }));
      if (technologyCards.length) next.technologyCards = technologyCards;

      const energyMix = (energyMixRes.data ?? []).map((row) => ({
        source: row.source,
        percentage: Number(row.share_pct ?? 0),
      }));
      if (energyMix.length) next.energyMix = energyMix;

      const operatingParameters = (operatingRes.data ?? []).map((row) => ({
        parameter: row.parameter,
        value: row.value ?? "",
      }));
      if (operatingParameters.length) next.operatingParameters = operatingParameters;

      setResult({ id: projectId, overrides: next, numericCapex: financial?.capex ?? null, breakeven: { dscr1x: financial?.dscr_1x_connections ?? null, irrZero: financial?.irr_zero_connections ?? null, dsraMonths: financial?.dsra_months ?? null } });
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  return { breakeven: result && result.id === projectId ? result.breakeven : { dscr1x: null, irrZero: null, dsraMonths: null }, overrides: result && result.id === projectId ? result.overrides : {}, numericCapex: result && result.id === projectId ? result.numericCapex : null, loading };
}
