import { useEffect, useMemo, useState } from "react";
import { Download, FolderOpen, Pencil, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Absent, BarRow, Bars, Caption, Grid2, Legend, Pill, RecordCard, Seg, Src, TD, TH, Tile, seriesClass } from "@/components/project/record";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useAuth } from "@/contexts/AuthContext";
import { useProjectListings, type ProjectListing } from "@/hooks/useProjectListings";
import { useBundles } from "@/hooks/useBundles";
import { useInvestorQualification } from "@/hooks/useInvestorQualification";
import { usePublicFundingRows } from "@/hooks/usePublicFundingRows";
import { usePortfolioCarbon } from "@/hooks/usePortfolioCarbon";
import { ContingentCapexPanel, SupportPerEquityPanel } from "@/components/platform/PublicFundingViews";
import { bundleTotals, financedAbsenceCopy, financedEmissions, portfolioGroups, prospects, teaserExport, type Financed } from "@/lib/portfolio";
import { ACCESS_STATE_LABEL, normaliseStage } from "@/lib/access";
import { absenceCopy } from "@/lib/projectAbsence";
import { cardStat } from "@/lib/opportunityCard";
import { money } from "@/lib/bands";
import { bundleExactFigures } from "@/lib/figureDisclosure";
import { countryName, readable } from "@/lib/projectDisclosure";
import { Link } from "@/lib/router-compat";
import { toast } from "sonner";

const NOT_PROVIDED = absenceCopy({ kind: "absence", reason: "not_provided" }, "");
const tonnes = (value: number) => `${Math.round(value).toLocaleString("en-GB")} t CO2e`;
const covers = (count: number, total: number) => `Covers ${count} of ${total} selected ${total === 1 ? "project" : "projects"}`;

type Interest = Pick<Tables<"project_interest">, "project_id" | "stage" | "indicated_commitment">;
type OwnedProject = Pick<Tables<"project">, "id" | "title" | "public_ref" | "country_code" | "technology" | "lifecycle_stage">;
type Holding = { id: string; title: string; publicRef: string | null; country: string | null; stage: string | null; commitment: number | null; capex: number | null };

/** Closed deals: project_interest rows at the closed stage, with what the accepted investor can read of each project. */
function useHoldings(listings: ProjectListing[]) {
  const { user } = useAuth();
  const [state, setState] = useState<{ interests: Interest[]; projects: OwnedProject[]; capex: Map<string, number | null>; loading: boolean; failed: boolean }>({ interests: [], projects: [], capex: new Map(), loading: true, failed: false });
  useEffect(() => {
    if (!user) return;
    let active = true;
    void (async () => {
      const interests = await supabase.from("project_interest").select("project_id,stage,indicated_commitment").eq("investor_user_id", user.id);
      const closed = (interests.data ?? []).filter((row) => normaliseStage(row.stage) === "closed");
      const ids = closed.map((row) => row.project_id);
      const [projects, summaries] = ids.length ? await Promise.all([
        supabase.from("project").select("id,title,public_ref,country_code,technology,lifecycle_stage").in("id", ids),
        supabase.from("financial_summary").select("project_id,capex").in("project_id", ids),
      ]) : [{ data: [], error: null }, { data: [], error: null }];
      if (!active) return;
      setState({ interests: closed, projects: projects.data ?? [], capex: new Map((summaries.data ?? []).map((row) => [row.project_id, row.capex])), loading: false, failed: Boolean(interests.error || projects.error || summaries.error) });
    })();
    return () => { active = false; };
  }, [user?.id]);
  const holdings = useMemo<Holding[]>(() => {
    const owned = new Map(state.projects.map((row) => [row.id, row]));
    const listed = new Map(listings.map((row) => [row.id, row]));
    return state.interests.map((interest) => {
      const project = owned.get(interest.project_id);
      const listing = listed.get(interest.project_id);
      return {
        id: interest.project_id,
        title: project?.title ?? listing?.title ?? "Closed deal",
        publicRef: project?.public_ref ?? listing?.publicRef ?? null,
        country: project ? countryName(project.country_code) : listing?.country ?? null,
        stage: project ? readable(project.lifecycle_stage) : listing?.stage ?? null,
        commitment: interest.indicated_commitment === null ? null : Number(interest.indicated_commitment),
        capex: state.capex.get(interest.project_id) ?? null,
      };
    });
  }, [state, listings]);
  return { holdings, loading: state.loading, failed: state.failed };
}

function FinancedEmissions({ rows }: { rows: { holding: Holding; financed: Financed }[] }) {
  const computed = rows.flatMap((row) => row.financed.kind === "value" ? [row.financed.tonnes] : []);
  const total = computed.reduce((sum, value) => sum + value, 0);
  const figure = (value: number) => Math.round(value).toLocaleString("en-GB");
  return <RecordCard title="Financed emissions" pill={<Pill tone="accent">Computed</Pill>}>
    {rows.length === 0 ? <Absent>No holding can be computed yet.</Absent> : <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="overflow-x-auto"><table className="w-full min-w-[460px] table-fixed border-collapse text-[13px]">
        <colgroup><col /><col className="w-[16%]" /><col className="w-[26%]" /><col className="w-[22%]" /></colgroup>
        <thead><tr className="border-b border-border"><th scope="col" className={TH}>Asset</th><th scope="col" className={cn(TH, "text-right")}>Stake</th><th scope="col" className={cn(TH, "text-right")}>Project tCO2e/yr</th><th scope="col" className={cn(TH, "pr-0 text-right")}>Your share</th></tr></thead>
        <tbody>
          {rows.map(({ holding, financed }) => <tr key={holding.id} className="border-b border-border">
            <th scope="row" className={cn(TD, "break-words text-left font-normal")}>{holding.title}</th>
            {financed.kind === "value" ? <>
              <td className={cn(TD, "text-right tabular-nums")}>{financed.sharePct.toFixed(1)}%</td>
              <td className={cn(TD, "text-right tabular-nums")}>{figure(financed.inputs.projectTonnes)}</td>
              <td className={cn(TD, "pr-0 text-right tabular-nums")}>{figure(financed.tonnes)}</td>
            </> : <td colSpan={3} className={cn(TD, "pr-0 text-right text-[12.5px] text-muted-foreground")}>{financedAbsenceCopy(financed.missing)}</td>}
          </tr>)}
          <tr><th scope="row" className={cn(TD, "text-left font-semibold")}>Total attributed</th><td colSpan={3} className={cn(TD, "pr-0 text-right font-semibold tabular-nums")}>{computed.length ? figure(total) : <Absent>{NOT_PROVIDED}</Absent>}</td></tr>
        </tbody>
      </table></div>
      {computed.length > 0 && <div className="mx-auto w-[130px] text-center" role="img" aria-label={`${tonnes(total)} a year financed and attributed to you`}>
        <div className="mb-[5px] font-display text-[15px] font-semibold tabular-nums">{figure(total)}</div>
        <div className="h-[90px] rounded-t-[7px] bg-success" />
        <div className="mt-[7px] text-[11px] text-muted-foreground">Financed<br />attributed tCO2e/yr</div>
      </div>}
    </div>}
    <Src><b>Financed emissions</b> are the share of each project's annual emissions attributable to you, in proportion to your stake: indicated commitment over developer-stated capex. <b>Computed</b> with country factors from the DHC Market library. No fallback factor is used.</Src>
  </RecordCard>;
}

/** Equity sought on a fixed scale. The EUR 100M and EUR 200M lines are reference marks only. */
function EquityScale({ equity, count, total }: { equity: number; count: number; total: number }) {
  const max = Math.max(250_000_000, equity * 1.1);
  const at = (value: number) => `${Math.min(100, value / max * 100)}%`;
  return <div>
    <div className="mb-[11px] flex items-baseline justify-between gap-3"><span className="text-xs text-muted-foreground">Equity across the bundle</span>{count ? <b className="font-display text-[17px] font-semibold tracking-[-.022em]">{money(equity)}</b> : <Absent>No exact figures available</Absent>}</div>
    <div className="relative h-[9px] rounded-[5px] bg-border" role="img" aria-label={`${count ? money(equity) : "No exact figure"} equity sought, on a scale with reference marks at EUR 100M and EUR 200M`}>
      {count > 0 && <span className="absolute inset-y-0 left-0 rounded-[5px] bg-foreground" style={{ width: at(equity) }} />}
      {[100, 200].map((mark) => <span key={mark} className="absolute -top-1 h-[17px] w-px bg-muted-foreground" style={{ left: at(mark * 1_000_000) }} />)}
    </div>
    <div className="relative mt-1.5 h-4 text-[10px] text-muted-foreground" aria-hidden="true"><span className="absolute left-0">0</span>{[100, 200].map((mark) => <span key={mark} className="absolute -translate-x-1/2" style={{ left: at(mark * 1_000_000) }}>EUR {mark}M</span>)}</div>
    <p className="mt-[9px] text-[11px] text-muted-foreground">{covers(count, total)}, developer-stated. EUR 100M and EUR 200M are reference marks, not targets.</p>
  </div>;
}

const figure = (project: ProjectListing, key: "capacity" | "capex" | "minTicket") => {
  const exact = bundleExactFigures(project) !== null;
  const value = key === "capacity" ? (exact && project.capacityMw > 0 ? `${project.capacityMw} MW` : project.capacityBand)
    : key === "capex" ? (exact && project.capex !== null ? money(project.capex) : project.capexBand)
    : (exact && project.minTicket !== null ? money(project.minTicket) : project.minTicketBand);
  return cardStat(`stage.${key}`, project.stage, value ?? null).text;
};

export default function Portfolio() {
  const { qualified, loading: qualificationLoading } = useInvestorQualification();
  const { projects, loading, error } = useProjectListings();
  const { bundles, saveBundle, renameBundle, deleteBundle } = useBundles();
  const { holdings, loading: holdingsLoading, failed: holdingsFailed } = useHoldings(projects);
  const [compare, setCompare] = useState<string[]>([]);
  const [filters, setFilters] = useState({ country: "all", stage: "all", technology: "all", instrument: "all" });
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [action, setAction] = useState<{ kind: "rename" | "delete"; id: string; name: string } | null>(null);

  const holdingIds = useMemo(() => new Set(holdings.map((holding) => holding.id)), [holdings]);
  const tracked = useMemo(() => prospects(projects, holdingIds), [projects, holdingIds]);
  const compared = tracked.filter((project) => compare.includes(project.id));
  const list = useMemo(() => projects.filter((p) => Object.entries(filters).every(([key, value]) => value === "all" || p[key as keyof typeof p] === value)), [projects, filters]);
  const chosen = projects.filter((p) => selected.includes(p.id));
  const carbon = usePortfolioCarbon(useMemo(() => [...holdingIds, ...selected], [holdingIds, selected]));
  const financed = holdings.map((holding) => ({ holding, financed: financedEmissions({ commitment: holding.commitment, capex: holding.capex, carbon: carbon.byProject.get(holding.id) }) }));
  const totals = bundleTotals(chosen, carbon.byProject);
  const fundingLabels = useMemo(() => new Map(projects.map((p) => [p.id, p.title])), [projects]);
  const funding = usePublicFundingRows(selected, fundingLabels);
  const equityByProject = new Map(chosen.filter((p) => bundleExactFigures(p) !== null && funding.capexByProject.has(p.id)).map((p) => [p.id, p.equitySought]));
  const byCountry = portfolioGroups(chosen, "country", "capex");
  const byTechnology = portfolioGroups(chosen, "technology", "capacityMw");

  const save = async () => { setBusy(true); try { const result = await saveBundle({ ...editing ? { id: editing } : {}, name: name.trim(), notes: notes.trim() || null, projectIds: selected }); if (!result.ok) throw new Error(result.error); setEditing(result.data.id); setSaveOpen(false); toast.success("Bundle saved"); } catch (e) { toast.error(e instanceof Error ? e.message : "Could not save bundle"); } finally { setBusy(false); } };
  const update = async () => { if (!action) return; setBusy(true); try { const result = action.kind === "delete" ? await deleteBundle(action.id) : await renameBundle(action.id, action.name.trim()); if (!result.ok) throw new Error(result.error); if (action.kind === "delete" && editing === action.id) { setEditing(null); setSelected([]); } setAction(null); } catch (e) { toast.error(e instanceof Error ? e.message : "Change was not saved"); } finally { setBusy(false); } };
  const exportSelection = () => { const url = URL.createObjectURL(new Blob([teaserExport(chosen)], { type: "text/csv;charset=utf-8" })); const a = document.createElement("a"); a.href = url; a.download = "dhc-market-bundle-teasers.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); };

  const summary = [
    { label: "Total capex", value: totals.capexCount ? money(totals.capex) : "No exact figures available", note: `${covers(totals.capexCount, totals.total)}, developer-stated` },
    { label: "Technologies", value: String(totals.technologies.length), note: totals.technologies.join(", ") },
    { label: "Total capacity", value: totals.capacityCount ? `${totals.capacity.toLocaleString("en-GB")} MW` : "No exact figures available", note: `${covers(totals.capacityCount, totals.total)}, developer-stated` },
    { label: "Annual CO2 reduction", value: carbon.loading ? "Loading..." : totals.co2Count ? `${tonnes(totals.co2ReductionTonnes)} a year` : NOT_PROVIDED, note: `${covers(totals.co2Count, totals.total)}${totals.co2Missing.length ? `. Missing: ${totals.co2Missing.join("; ")}` : ""}` },
    { label: "Contracted offtake, share of design load", value: totals.contractedMin === null || totals.contractedMax === null ? NOT_PROVIDED : totals.contractedMin === totals.contractedMax ? `${totals.contractedMin.toFixed(0)}%` : `${totals.contractedMin.toFixed(0)}% to ${totals.contractedMax.toFixed(0)}%`, note: `${covers(totals.contractedCount, totals.total)}, developer-stated${totals.contractedCount > 1 ? ", lowest to highest" : ""}` },
  ];

  const committed = holdings.flatMap((holding) => holding.commitment !== null ? [holding.commitment] : []);
  const committedTotal = committed.reduce((sum, value) => sum + value, 0);
  const exposure = [...holdings.reduce((map, holding) => holding.commitment !== null && holding.country ? map.set(holding.country, (map.get(holding.country) ?? 0) + holding.commitment) : map, new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const shown = compared.length ? compared : tracked;
  const techTotal = byTechnology.reduce((sum, row) => sum + row.value, 0);
  const capexTotal = byCountry.reduce((sum, row) => sum + row.value, 0);

  return <div className="workspace-container">
    <header className="mb-4"><h1 className="font-display text-2xl font-semibold tracking-[-.02em]">Portfolio</h1><p className="mt-1.5 text-[13px] text-muted-foreground">What you hold, and what you are weighing up. Deals in flight are under Investing.</p></header>

    <Tabs defaultValue="holdings">
      <TabsList className="mb-4 h-auto w-full justify-start gap-0.5 rounded-none border-b border-border bg-transparent p-0"><TabsTrigger value="holdings" className="-mb-px rounded-none border-b-2 border-transparent bg-transparent px-[13px] py-[9px] text-[12.5px] font-semibold text-muted-foreground shadow-none data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none">Holdings</TabsTrigger><TabsTrigger value="prospects" className="-mb-px rounded-none border-b-2 border-transparent bg-transparent px-[13px] py-[9px] text-[12.5px] font-semibold text-muted-foreground shadow-none data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none">Prospects</TabsTrigger></TabsList>

      <TabsContent value="holdings" className="mt-0 grid gap-4">
        {holdingsFailed ? <p role="alert" className="text-sm text-destructive">Your holdings could not be loaded.</p>
          : holdingsLoading ? <p role="status" className="text-sm text-muted-foreground">Loading your holdings...</p>
          : holdings.length === 0 ? <RecordCard title="Your positions"><Absent>You hold no projects yet. A project appears here once a deal with a developer introduced here is closed.</Absent></RecordCard>
          : <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Tile label="Capital committed" value={committed.length ? money(committedTotal) : NOT_PROVIDED} absent={!committed.length} caption={`Indicated commitments on ${committed.length} of ${holdings.length} closed ${holdings.length === 1 ? "deal" : "deals"}`} />
              <Tile label="Positions" value={holdings.length} caption="Closed deals with developers introduced here" />
              <Tile label="Countries" value={new Set(holdings.flatMap((holding) => holding.country ? [holding.country] : [])).size} caption="Countries across your positions" />
            </div>
            <Grid2>
              <RecordCard title="Country exposure" pill={<Pill tone="accent">By capital committed</Pill>}>
                {exposure.length ? <Bars>{exposure.map(([country, value], index) => <BarRow key={country} label={country} value={`${money(value)} \u00b7 ${(value / committedTotal * 100).toFixed(0)}%`} share={value / committedTotal * 100} fill={seriesClass(index)} />)}</Bars> : <Absent>{NOT_PROVIDED}: no indicated commitment is recorded.</Absent>}
                <Src><b>Computed</b> from your indicated commitments on closed deals.</Src>
              </RecordCard>
              <RecordCard title="Your positions">
                <div className="overflow-x-auto"><table className="w-full min-w-[480px] table-fixed border-collapse text-[13px]">
                  <colgroup><col /><col className="w-[18%]" /><col className="w-[19%]" /><col className="w-[12%]" /><col className="w-[20%]" /></colgroup>
                  <thead><tr className="border-b border-border"><th scope="col" className={TH}>Asset</th><th scope="col" className={TH}>Country</th><th scope="col" className={cn(TH, "text-right")}>Committed</th><th scope="col" className={cn(TH, "text-right")}>Stake</th><th scope="col" className={cn(TH, "pr-0")}>Stage</th></tr></thead>
                  <tbody>{holdings.map((holding) => <tr key={holding.id} className="border-b border-border last:border-0">
                    <th scope="row" className={cn(TD, "break-words text-left font-normal")}>{holding.publicRef ? <Link to={`/app/projects/${holding.publicRef}`} className="font-medium text-primary hover:underline">{holding.title}</Link> : holding.title}</th>
                    <td className={cn(TD, "text-muted-foreground")}>{holding.country}</td>
                    <td className={cn(TD, "text-right tabular-nums")}>{holding.commitment !== null ? money(holding.commitment) : <Absent>{NOT_PROVIDED}</Absent>}</td>
                    <td className={cn(TD, "text-right tabular-nums")}>{holding.commitment !== null && holding.capex ? `${(holding.commitment / holding.capex * 100).toFixed(0)}%` : <Absent>{NOT_PROVIDED}</Absent>}</td>
                    <td className={cn(TD, "pr-0")}>{holding.stage && <Pill className="capitalize">{holding.stage}</Pill>}</td>
                  </tr>)}</tbody>
                </table></div>
                <Src>Committed is your indicated commitment. Stake is that commitment over <b>developer-stated</b> capex.</Src>
              </RecordCard>
            </Grid2>
          </>}
        {!holdingsLoading && !holdingsFailed && !carbon.loading && holdings.length > 0 && <FinancedEmissions rows={financed} />}
      </TabsContent>

      <TabsContent value="prospects" className="mt-0 grid gap-4">
        <RecordCard>
          <h2 className="font-display text-[13.5px] font-semibold">Compare before you commit</h2>
          <p className="mt-1 max-w-[62ch] text-[12.5px] text-muted-foreground">Arithmetic on figures already visible to you, across projects you have not invested in. Nothing on this tab is a position, and nothing leaves it.</p>
          {error ? <p role="alert" className="mt-3 text-sm text-destructive">Tracked projects could not be loaded.</p>
            : loading || holdingsLoading ? <p role="status" className="mt-3 text-[12.5px] text-muted-foreground">Loading tracked projects...</p>
            : <div className="mt-3 flex flex-wrap gap-2">
              {tracked.map((p) => { const on = compare.includes(p.id); return <button key={p.id} type="button" aria-pressed={on} onClick={() => setCompare((v) => on ? v.filter((id) => id !== p.id) : [...v, p.id])} className={cn("rounded-full border px-3 py-1 text-xs transition-colors", on ? "border-primary bg-primary/10 font-semibold text-primary" : "border-border text-foreground hover:border-primary")}>{p.title}</button>; })}
              <Link to="/app/opportunities" className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">+ Add from opportunities</Link>
            </div>}
          {!loading && !error && tracked.length === 0 && <p className="mt-3"><Absent>You are not tracking any project. Add one to your watchlist or send a request from Opportunities.</Absent></p>}
        </RecordCard>

        {shown.length > 0 && <RecordCard title="Side by side" pill={<Pill>{shown.length} {shown.length === 1 ? "project" : "projects"}{compared.length ? " selected" : " tracked"}</Pill>}>
          <div className="overflow-x-auto"><table className="w-full min-w-[720px] table-fixed border-collapse text-[13px]">
            <colgroup><col /><col className="w-[12%]" /><col className="w-[13%]" /><col className="w-[12%]" /><col className="w-[13%]" /><col className="w-[13%]" /><col className="w-[16%]" /></colgroup>
            <thead><tr className="border-b border-border"><th scope="col" className={TH}>Project</th><th scope="col" className={TH}>Country</th><th scope="col" className={TH}>Stage</th><th scope="col" className={cn(TH, "text-right")}>Capacity</th><th scope="col" className={cn(TH, "text-right")}>Capex</th><th scope="col" className={cn(TH, "text-right")}>Min ticket</th><th scope="col" className={cn(TH, "pr-0 text-right")}>Access</th></tr></thead>
            <tbody>{shown.map((p) => <tr key={p.id} className="border-b border-border last:border-0">
              <th scope="row" className={cn(TD, "break-words text-left font-normal")}><Link to={`/app/projects/${p.publicRef}`} className="font-medium text-primary hover:underline">{p.title}</Link>{p.watchlisted && <span className="block text-[11px] text-muted-foreground">On your watchlist</span>}</th>
              <td className={cn(TD, "text-muted-foreground")}>{p.country}</td>
              <td className={cn(TD, "capitalize text-muted-foreground")}>{p.stage}</td>
              <td className={cn(TD, "text-right tabular-nums")}>{figure(p, "capacity")}</td>
              <td className={cn(TD, "text-right tabular-nums")}>{figure(p, "capex")}</td>
              <td className={cn(TD, "text-right tabular-nums")}>{figure(p, "minTicket")}</td>
              <td className={cn(TD, "pr-0 text-right text-[12px] text-muted-foreground")}>{ACCESS_STATE_LABEL[p.accessState]}</td>
            </tr>)}</tbody>
          </table></div>
          <Src><b>Developer-stated.</b> Figures are bands until the developer accepts your request. {compared.length ? <button type="button" className="font-semibold text-primary underline" onClick={() => setCompare([])}>Show all tracked projects</button> : "Select projects above to narrow the comparison."}</Src>
        </RecordCard>}

        <RecordCard title="Bundle builder" pill={<Pill tone="accent">Overview only</Pill>}>
          <p className="mb-3 text-[12.5px] text-muted-foreground">Comparing projects and bundling them are different questions, so this carries its own selection.</p>
          {qualificationLoading ? <p role="status" className="text-[12.5px] text-muted-foreground">Checking investment mandate...</p>
            : !qualified ? <div className="space-y-3"><p className="text-[13px]">Complete your investment mandate to build and save bundles.</p><Button size="sm" asChild><Link to="/app/settings#investor">Complete investment mandate</Link></Button></div>
            : <>
            {bundles.length > 0 && <div className="mb-4"><h3 className="mb-1 text-[11px] text-muted-foreground">Saved bundles</h3><ul>{bundles.map((b) => <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-[9px] last:border-0"><div><b className="block text-[13px] font-semibold">{b.name}</b><span className="text-[11.5px] text-muted-foreground">{b.projectIds.length} projects, updated {new Date(b.updated_at).toLocaleDateString("en-GB")}</span></div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => { setSelected(b.projectIds); setEditing(b.id); setName(b.name); setNotes(b.notes ?? ""); }}><FolderOpen className="h-4 w-4" />Open</Button><Button variant="ghost" size="icon" aria-label={`Rename ${b.name}`} onClick={() => setAction({ kind: "rename", id: b.id, name: b.name })}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label={`Delete ${b.name}`} onClick={() => setAction({ kind: "delete", id: b.id, name: b.name })}><Trash2 className="h-4 w-4" /></Button></div></li>)}</ul></div>}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{(["country", "stage", "technology", "instrument"] as const).map((key) => <div key={key}><Label htmlFor={`bundle-${key}`} className="text-[11px] capitalize text-muted-foreground">{key}</Label><Select value={filters[key]} onValueChange={(value) => setFilters((f) => ({ ...f, [key]: value }))}><SelectTrigger id={`bundle-${key}`} className="mt-1 h-9"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All</SelectItem>{[...new Set(projects.flatMap((p) => p[key] ? [p[key]] : []))].sort().map((value) => <SelectItem key={value} value={value}>{value.replaceAll("_", " ")}</SelectItem>)}</SelectContent></Select></div>)}</div>
            {error ? <p role="alert" className="mt-4 text-sm text-destructive">Listings could not be loaded.</p> : loading ? <p role="status" className="mt-4 text-[12.5px] text-muted-foreground">Loading listings...</p> : <div className="mt-3 grid gap-2 sm:grid-cols-2">{list.map((p) => { const on = selected.includes(p.id); return <Label key={p.id} className={cn("flex cursor-pointer items-center gap-3 rounded-[9px] border px-3 py-2.5", on ? "border-primary" : "border-border")}>
              <Checkbox aria-label={`Add ${p.title} to bundle`} checked={on} onCheckedChange={(checked) => setSelected((v) => checked ? [...v, p.id] : v.filter((id) => id !== p.id))} />
              <span className="min-w-0 flex-1 break-words text-[12.5px] font-semibold">{p.title}</span>
              <span className="shrink-0 text-right text-[11px] font-normal text-muted-foreground">{p.country}<span className="block font-display text-[12.5px] font-semibold tabular-nums text-foreground">{figure(p, "capex")}</span></span>
            </Label>; })}</div>}
            {!loading && !error && !list.length && <p className="mt-3"><Absent>No projects match these filters.</Absent></p>}

            {chosen.length > 0 && <div className="mt-5 grid gap-x-6 gap-y-5 border-t border-border pt-4 lg:grid-cols-2">
              <div className="grid content-start gap-4">
                <EquityScale equity={totals.equity} count={totals.equityCount} total={totals.total} />
                <dl className="grid gap-2 sm:grid-cols-2">{summary.map((item) => <div key={item.label} className="flex min-w-0 flex-col-reverse justify-end rounded-[10px] border border-border bg-background px-3 py-[11px]">
                  <p className="mt-1 text-[11px] text-muted-foreground">{item.note}</p>
                  <dd className="mt-1 break-words font-display text-[15px] font-semibold tabular-nums">{item.value}</dd>
                  <dt className="text-[10px] uppercase tracking-[.07em] text-muted-foreground">{item.label}</dt>
                </div>)}</dl>
              </div>
              <div className="grid content-start gap-4">
                {byTechnology.length > 0 && <div><Caption className="mb-1.5">Technology, by capacity</Caption><Seg tall parts={byTechnology.map((row, index) => ({ label: row.name, share: row.value, fill: seriesClass(index) }))} label={byTechnology.map((row) => `${row.name} ${row.value} MW`).join(", ")} /><Legend parts={byTechnology.map((row, index) => ({ label: row.name, share: row.value, fill: seriesClass(index), value: `${(row.value / techTotal * 100).toFixed(0)}%` }))} /><p className="mt-1.5 text-[11px] text-muted-foreground">{covers(totals.capacityCount, totals.total)}, developer-stated</p></div>}
                {byCountry.length > 0 && <div><Caption className="mb-[9px]">Country exposure of this selection, by capex</Caption><Bars tight>{byCountry.map((row, index) => <BarRow key={row.name} label={row.name} value={`${(row.value / capexTotal * 100).toFixed(0)}%`} share={row.value / capexTotal * 100} fill={seriesClass(index)} />)}</Bars><p className="mt-1.5 text-[11px] text-muted-foreground">{covers(totals.capexCount, totals.total)}, developer-stated</p></div>}
              </div>
            </div>}
            {chosen.length > 0 && <div className="mt-4 flex flex-wrap gap-2"><Button size="sm" onClick={() => { if (!editing) { setName(`Bundle ${new Date().toLocaleDateString("en-GB")}`); setNotes(""); } setSaveOpen(true); }}><Save className="h-4 w-4" />Save bundle</Button><Button size="sm" variant="outline" onClick={exportSelection}><Download className="h-4 w-4" />Export teaser figures</Button><Button size="sm" variant="outline" onClick={() => { setSelected([]); setEditing(null); }}>Clear bundle</Button></div>}
            <Src>A bundling overview only. Aggregating projects into a single financial product is done through a bank or an SPV, not by this platform.</Src>
          </>}
        </RecordCard>

        {qualified && chosen.length > 0 && <RecordCard title="Correlated risk" pill={<Pill>Bundle selection</Pill>}>
          <p className="mb-3 text-[12.5px] text-muted-foreground">{funding.loading ? "Checking which records are open to you..." : `${funding.visibleProjects} of ${chosen.length} selected ${chosen.length === 1 ? "project has" : "projects have"} public-funding records open to you.`}</p>
          {funding.failed ? <p role="alert" className="text-sm text-destructive">Public-funding records could not be loaded.</p> : funding.loading ? null : <Grid2><ContingentCapexPanel rows={funding.rows} capexByProject={funding.capexByProject} scope="Selected projects whose records are open to you" /><SupportPerEquityPanel rows={funding.rows} equityByProject={equityByProject} /></Grid2>}
        </RecordCard>}
      </TabsContent>
    </Tabs>

    <Dialog open={saveOpen} onOpenChange={setSaveOpen}><DialogContent><DialogHeader><DialogTitle>Save bundle</DialogTitle><DialogDescription>Saved privately. Nothing is sent to developers.</DialogDescription></DialogHeader><Label htmlFor="bundle-name">Name</Label><Input id="bundle-name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /><Label htmlFor="bundle-notes">Notes</Label><Textarea id="bundle-notes" value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} /><DialogFooter><Button variant="outline" onClick={() => setSaveOpen(false)}>Cancel</Button><Button onClick={() => void save()} disabled={busy || !name.trim()}>Save</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={Boolean(action)} onOpenChange={(open) => { if (!open) setAction(null); }}><DialogContent><DialogHeader><DialogTitle>{action?.kind === "delete" ? "Delete bundle?" : "Rename bundle"}</DialogTitle><DialogDescription>{action?.kind === "delete" ? "The projects themselves are not affected." : "Change the name of your private bundle."}</DialogDescription></DialogHeader>{action?.kind === "rename" && <Input aria-label="Bundle name" maxLength={120} value={action.name} onChange={(e) => setAction({ ...action, name: e.target.value })} />}<DialogFooter><Button variant="outline" onClick={() => setAction(null)}>Cancel</Button><Button onClick={() => void update()} disabled={busy || !action?.name.trim()}>Confirm</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
