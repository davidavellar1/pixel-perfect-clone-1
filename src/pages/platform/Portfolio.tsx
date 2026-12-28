import { useEffect, useMemo, useState } from "react";
import { Download, FolderOpen, Pencil, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Absent, BarRow, Bars, Caption, Legend, Pill, Reads, RecordCard, Seg, Src, TD, TH, Tile, seriesClass } from "@/components/project/record";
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
import { UNAWARDED, bodyLabel, contingentCapex, statusLabel, supportPerEquityEuro } from "@/lib/publicFundingViews";
import { attributableCapacity, bundleTotals, closeWindow, financedAbsenceCopy, financedEmissions, portfolioFigures, portfolioGroups, prospects, teaserExport, type Financed } from "@/lib/portfolio";
import { ACCESS_STATE_LABEL, normaliseStage } from "@/lib/access";
import type { ReactNode } from "react";
import { absenceCopy } from "@/lib/projectAbsence";
import { cardStat } from "@/lib/opportunityCard";
import { money } from "@/lib/bands";
import { bundleExactFigures } from "@/lib/figureDisclosure";
import { countryName, readable } from "@/lib/projectDisclosure";
import { Link } from "@/lib/router-compat";
import { toast } from "sonner";

const NOT_PROVIDED = absenceCopy({ kind: "absence", reason: "not_provided" }, "");
const NO_EXACT = "No exact figures available";
const whole = (value: number) => Math.round(value).toLocaleString("en-GB");
const tonnes = (value: number) => `${whole(value)} t CO2e`;
const covers = (count: number, total: number) => `Covers ${count} of ${total} selected ${total === 1 ? "project" : "projects"}`;
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const NUM = "text-right tabular-nums";
const TAB = "-mb-px rounded-none border-b-2 border-transparent bg-transparent px-[13px] py-[9px] text-[12.5px] font-semibold text-muted-foreground shadow-none data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none";

type Interest = Pick<Tables<"project_interest">, "project_id" | "stage" | "indicated_commitment">;
type OwnedProject = Pick<Tables<"project">, "id" | "title" | "public_ref" | "country_code" | "technology" | "lifecycle_stage">;
type Holding = { id: string; title: string; publicRef: string | null; country: string | null; stage: string | null; commitment: number | null; capex: number | null; capacityMw: number | null };
type FinancedRow = { holding: Holding; financed: Financed; avoided: number | null };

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
        capacityMw: listing && bundleExactFigures(listing) !== null && listing.capacityMw > 0 ? listing.capacityMw : null,
      };
    });
  }, [state, listings]);
  return { holdings, loading: state.loading, failed: state.failed };
}

/** One column of the avoided against financed comparison, scaled to the taller of the two. */
function Column({ value, max, label, fill }: { value: number; max: number; label: ReactNode; fill: string }) {
  return <div className="max-w-[120px] text-center">
    <div className="mb-[5px] font-display text-[15px] font-semibold tabular-nums">{whole(value)}</div>
    <div className={cn("rounded-t-[7px]", fill)} style={{ height: `${max > 0 ? Math.max(2, Math.abs(value) / max * 120) : 2}px` }} />
    <div className="mt-[7px] text-[11px] text-muted-foreground">{label}</div>
  </div>;
}

function FinancedEmissions({ rows }: { rows: FinancedRow[] }) {
  const computed = rows.flatMap((row) => row.financed.kind === "value" ? [row.financed.tonnes] : []);
  const total = computed.reduce((sum, value) => sum + value, 0);
  const avoided = rows.flatMap((row) => row.avoided !== null ? [row.avoided] : []).reduce((sum, value) => sum + value, 0);
  const max = Math.max(Math.abs(total), Math.abs(avoided));
  return <RecordCard title="Financed emissions" pill={<Pill tone="accent">Computed &middot; no new fields</Pill>}>
    {rows.length === 0 ? <Absent>No holding can be computed yet.</Absent> : <div className="grid gap-6 lg:grid-cols-2">
      <div className="overflow-x-auto"><table className="w-full min-w-[460px] table-fixed border-collapse text-[13px]">
        <colgroup><col /><col className="w-[16%]" /><col className="w-[27%]" /><col className="w-[22%]" /></colgroup>
        <thead><tr className="border-b border-border"><th scope="col" className={TH}>Asset</th><th scope="col" className={cn(TH, "text-right")}>Stake</th><th scope="col" className={cn(TH, "text-right")}>Project tCO2e/yr</th><th scope="col" className={cn(TH, "pr-0 text-right")}>Your share</th></tr></thead>
        <tbody>
          {rows.map(({ holding, financed }) => <tr key={holding.id} className="border-b border-border">
            <th scope="row" className={cn(TD, "break-words text-left font-normal")}>{holding.title}</th>
            {financed.kind === "value" ? <>
              <td className={cn(TD, NUM)}>{financed.sharePct.toFixed(0)}%</td>
              <td className={cn(TD, NUM)}>{whole(financed.inputs.projectTonnes)}</td>
              <td className={cn(TD, NUM, "pr-0")}>{whole(financed.tonnes)}</td>
            </> : <td colSpan={3} className={cn(TD, "pr-0 text-right text-[12.5px] text-muted-foreground")}>{financedAbsenceCopy(financed.missing)}</td>}
          </tr>)}
          <tr><th scope="row" className={cn(TD, "text-left font-semibold")}>Total attributed</th><td colSpan={3} className={cn(TD, NUM, "pr-0 font-semibold")}>{computed.length ? whole(total) : <Absent>{NOT_PROVIDED}</Absent>}</td></tr>
        </tbody>
      </table></div>
      <div className="flex items-center justify-center">
        {computed.length > 0 ? <div className="grid w-full max-w-[300px] grid-cols-2 items-end justify-items-center gap-3" role="img" aria-label={`${tonnes(avoided)} a year avoided and ${tonnes(total)} a year financed, both attributed to you`}>
          <Column value={avoided} max={max} fill="bg-warning" label={<>Avoided<br />attributed tCO2e/yr</>} />
          <Column value={total} max={max} fill="bg-success" label={<>Financed<br />attributed tCO2e/yr</>} />
        </div> : <Absent>No comparison is drawn until a position can be computed.</Absent>}
      </div>
    </div>}
    <Src><b>Financed emissions</b> are the share of each project's annual emissions attributable to you, in proportion to your stake: indicated commitment over developer-stated capex. <b>Avoided</b> is the same share of the project's reduction against the country counterfactual. <b>Computed</b> with country factors from the DHC Market library. No fallback factor is used.</Src>
  </RecordCard>;
}

/** Equity sought on a fixed scale. The EUR 100M and EUR 200M lines are reference marks only. */
function EquityScale({ equity, count, total }: { equity: number; count: number; total: number }) {
  const max = Math.max(200_000_000, equity);
  const at = (value: number) => `${Math.min(100, value / max * 100)}%`;
  return <div>
    <div className="mb-[11px] flex items-baseline justify-between gap-3"><span className="text-xs text-muted-foreground">Equity across the bundle</span>{count ? <b className="font-display text-[17px] font-semibold tracking-[-.022em]">{money(equity)}</b> : <Absent>{NO_EXACT}</Absent>}</div>
    <div className="relative h-[9px] rounded-[5px] bg-border" role="img" aria-label={`${count ? money(equity) : "No exact figure"} equity sought, on a scale with reference marks at EUR 100M and EUR 200M`}>
      {count > 0 && <span className="absolute inset-y-0 left-0 rounded-[5px] bg-foreground" style={{ width: at(equity) }} />}
      {[100, 200].map((mark) => <span key={mark} className="absolute -top-[3px] h-[15px] w-px bg-muted-foreground" style={{ left: at(mark * 1_000_000) }} />)}
    </div>
    <div className="relative mt-1.5 h-4 text-[9.5px] text-muted-foreground" aria-hidden="true"><span className="absolute left-0">0</span><span className="absolute -translate-x-1/2" style={{ left: at(100_000_000) }}>EUR 100M</span><span className="absolute -translate-x-full" style={{ left: at(200_000_000) }}>EUR 200M</span></div>
    <p className="mt-[9px] text-[11px] text-muted-foreground">{covers(count, total)}, developer-stated. EUR 100M and EUR 200M are reference marks, not targets.</p>
  </div>;
}

type FigureKey = "capacity" | "capex" | "minTicket" | "equitySought";
const figure = (project: ProjectListing, key: FigureKey) => {
  const exact = bundleExactFigures(project) !== null;
  const value = key === "capacity" ? (exact && project.capacityMw > 0 ? `${project.capacityMw} MW` : project.capacityBand)
    : key === "capex" ? (exact && project.capex !== null ? money(project.capex) : project.capexBand)
    : key === "equitySought" ? (exact && project.equitySought !== null ? money(project.equitySought) : project.equitySoughtBand)
    : (exact && project.minTicket !== null ? money(project.minTicket) : project.minTicketBand);
  return cardStat(`stage.${key}`, project.stage, value ?? null);
};
const Figure = ({ project, field }: { project: ProjectListing; field: FigureKey }) => { const stat = figure(project, field); return stat.absent ? <Absent>{stat.text}</Absent> : <>{stat.text}</>; };

export default function Portfolio() {
  const { qualified, loading: qualificationLoading } = useInvestorQualification();
  const { projects, loading, error } = useProjectListings();
  const { bundles, saveBundle, renameBundle, deleteBundle } = useBundles();
  const { holdings, loading: holdingsLoading, failed: holdingsFailed } = useHoldings(projects);
  const [removed, setRemoved] = useState<string[]>([]);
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
  // Comparison selection: every tracked project until the member takes one out. Separate from the bundle selection.
  const shown = useMemo(() => tracked.filter((project) => !removed.includes(project.id)), [tracked, removed]);
  const shownIds = useMemo(() => shown.map((project) => project.id), [shown]);
  const list = useMemo(() => projects.filter((p) => Object.entries(filters).every(([key, value]) => value === "all" || p[key as keyof typeof p] === value)), [projects, filters]);
  const chosen = projects.filter((p) => selected.includes(p.id));
  const carbon = usePortfolioCarbon(useMemo(() => [...holdingIds, ...selected], [holdingIds, selected]));
  const financed: FinancedRow[] = holdings.map((holding) => {
    const entry = carbon.byProject.get(holding.id);
    const result = financedEmissions({ commitment: holding.commitment, capex: holding.capex, carbon: entry });
    return { holding, financed: result, avoided: result.kind === "value" && entry?.carbon.kind === "value" ? entry.carbon.value.reductionTonnes * result.sharePct / 100 : null };
  });
  const totals = bundleTotals(chosen, carbon.byProject);
  const fundingLabels = useMemo(() => new Map(projects.map((p) => [p.id, p.title])), [projects]);
  const funding = usePublicFundingRows(shownIds, fundingLabels);
  const byTechnology = portfolioGroups(chosen, "technology", "capacityMw");
  const techTotal = byTechnology.reduce((sum, row) => sum + row.value, 0);

  // Comparison arithmetic, over the selection above only.
  const compared = portfolioFigures(shown);
  const comparedCountries = portfolioGroups(shown, "country", "capex");
  const comparedCapex = comparedCountries.reduce((sum, row) => sum + row.value, 0);
  const comparedClose = closeWindow(shown.map((p) => p.targetCloseQuarter));
  const contingent = contingentCapex(funding.rows, funding.capexByProject);
  const support = supportPerEquityEuro(funding.rows, new Map(shown.filter((p) => bundleExactFigures(p) !== null && funding.capexByProject.has(p.id)).map((p) => [p.id, p.equitySought])));
  const supportCell = (p: ProjectListing) => {
    const rows = funding.rows.filter((row) => row.projectId === p.id && row.amount !== null);
    const sum = (match: (status: (typeof rows)[number]["status"]) => boolean) => rows.filter((row) => match(row.status)).reduce((n, row) => n + (row.amount ?? 0), 0);
    const awarded = sum((status) => status === "awarded");
    const pending = sum((status) => status !== null && UNAWARDED.includes(status));
    if (awarded > 0) return <Pill tone="ok">{money(awarded)} awarded</Pill>;
    if (pending > 0) return <Pill tone="warn">{money(pending)} sought</Pill>;
    if (p.publicFundingAwarded) return <Pill tone="ok">Awarded</Pill>;
    return p.publicSupport ? <Pill>Stated</Pill> : null;
  };

  const save = async () => { setBusy(true); try { const result = await saveBundle({ ...editing ? { id: editing } : {}, name: name.trim(), notes: notes.trim() || null, projectIds: selected }); if (!result.ok) throw new Error(result.error); setEditing(result.data.id); setSaveOpen(false); toast.success("Bundle saved"); } catch (e) { toast.error(e instanceof Error ? e.message : "Could not save bundle"); } finally { setBusy(false); } };
  const update = async () => { if (!action) return; setBusy(true); try { const result = action.kind === "delete" ? await deleteBundle(action.id) : await renameBundle(action.id, action.name.trim()); if (!result.ok) throw new Error(result.error); if (action.kind === "delete" && editing === action.id) { setEditing(null); setSelected([]); } setAction(null); } catch (e) { toast.error(e instanceof Error ? e.message : "Change was not saved"); } finally { setBusy(false); } };
  const exportSelection = () => { const url = URL.createObjectURL(new Blob([teaserExport(chosen)], { type: "text/csv;charset=utf-8" })); const a = document.createElement("a"); a.href = url; a.download = "dhc-market-bundle-teasers.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); };

  const summary = [
    { label: "Aggregate capex", value: totals.capexCount ? money(totals.capex) : NO_EXACT, note: `${covers(totals.capexCount, totals.total)}, developer-stated` },
    { label: "Aggregate capacity", value: totals.capacityCount ? `${totals.capacity.toLocaleString("en-GB")} MW` : NO_EXACT, note: `${covers(totals.capacityCount, totals.total)}, developer-stated` },
    { label: "CO2 avoided", value: carbon.loading ? "Loading..." : totals.co2Count ? `${whole(totals.co2ReductionTonnes)} t/yr` : NOT_PROVIDED, note: `${covers(totals.co2Count, totals.total)}${totals.co2Missing.length ? `. Missing: ${totals.co2Missing.join("; ")}` : ""}` },
    { label: "Offtake contracted, share of design load", value: totals.contractedMin === null || totals.contractedMax === null ? NOT_PROVIDED : totals.contractedMin === totals.contractedMax ? `${totals.contractedMin.toFixed(0)}%` : `${totals.contractedMin.toFixed(0)}% to ${totals.contractedMax.toFixed(0)}%`, note: `${covers(totals.contractedCount, totals.total)}, developer-stated${totals.contractedCount > 1 ? ", lowest to highest" : ""}` },
  ];
  // What the bundle has in common, as plain facts from the teaser. No marks, no verdicts.
  const instruments = chosen.flatMap((p) => p.instrument ? [p.instrument.replaceAll("_", " ")] : []);
  const instrumentSet = [...new Set(instruments)].sort();
  const bundleClose = closeWindow(chosen.map((p) => p.targetCloseQuarter));
  const bundleCountries = [...new Set(chosen.map((p) => p.country).filter(Boolean))].sort();
  const facts = [
    ...(instrumentSet.length ? [{ title: instrumentSet.length === 1 && instruments.length === chosen.length ? "Same instrument" : plural(instrumentSet.length, "instrument", "instruments"), detail: `${instrumentSet.join(", ")}, stated on ${instruments.length} of ${chosen.length}` }] : []),
    ...(bundleClose ? [{ title: "Close window", detail: `${bundleClose.from === bundleClose.to ? bundleClose.from : `${bundleClose.from} to ${bundleClose.to}`}, developer-stated on ${bundleClose.count} of ${chosen.length}` }] : []),
    { title: plural(bundleCountries.length, "jurisdiction", "jurisdictions"), detail: bundleCountries.join(", ") },
    { title: plural(totals.technologies.length, "technology", "technologies"), detail: totals.technologies.join(", ") },
  ];

  const committed = holdings.flatMap((holding) => holding.commitment !== null ? [holding.commitment] : []);
  const committedTotal = committed.reduce((sum, value) => sum + value, 0);
  const exposure = [...holdings.reduce((map, holding) => holding.commitment !== null && holding.country ? map.set(holding.country, (map.get(holding.country) ?? 0) + holding.commitment) : map, new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const stakes = holdings.flatMap((holding) => holding.commitment !== null && holding.capex ? [holding.commitment / holding.capex * 100] : []);
  const countries = new Set(holdings.flatMap((holding) => holding.country ? [holding.country] : [])).size;
  const attributable = attributableCapacity(holdings);

  return <div className="workspace-container">
    <header className="mb-5"><h1 className="text-balance font-display text-2xl font-bold tracking-[-.025em]">Portfolio</h1><p className="mt-[5px] max-w-[70ch] text-[13.5px] text-muted-foreground">What you hold, and what you are weighing up. Deals in flight are under Investing.</p></header>

    <Tabs defaultValue="holdings">
      <TabsList className="mb-4 h-auto w-full justify-start gap-0.5 overflow-x-auto rounded-none border-b border-border bg-transparent p-0"><TabsTrigger value="holdings" className={TAB}>Holdings</TabsTrigger><TabsTrigger value="prospects" className={TAB}>Prospects</TabsTrigger></TabsList>

      <TabsContent value="holdings" className="mt-0 grid gap-4">
        {holdingsFailed ? <p role="alert" className="text-sm text-destructive">Your holdings could not be loaded.</p>
          : holdingsLoading ? <p role="status" className="text-sm text-muted-foreground">Loading your holdings...</p>
          : holdings.length === 0 ? <RecordCard title="Your positions"><Absent>You hold no projects yet. A project appears here once a deal with a developer introduced here is closed.</Absent></RecordCard>
          : <>
            <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              <Tile label="Capital committed" value={committed.length ? money(committedTotal) : NOT_PROVIDED} absent={!committed.length} caption={`Indicated commitments on ${committed.length} of ${plural(holdings.length, "closed deal", "closed deals")}`} />
              <Tile label="Positions" value={holdings.length} caption={[plural(countries, "country", "countries"), stakes.length ? `${(stakes.reduce((n, v) => n + v, 0) / stakes.length).toFixed(0)}% average stake on ${stakes.length} of ${holdings.length}` : ""].filter(Boolean).join(" \u00b7 ")} />
              <Tile label="Attributable capacity" value={attributable.count ? `${attributable.mw.toLocaleString("en-GB", { maximumFractionDigits: 1 })} MW` : NOT_PROVIDED} absent={!attributable.count} caption={attributable.count ? `Stake times developer-stated capacity, on ${attributable.count} of ${plural(attributable.total, "position", "positions")}` : "Needs your indicated commitment and developer-stated capex and capacity"} />
              <Tile label="Target IRR at underwriting" value="Not recorded" absent caption="No return at underwriting is stored for a position. Case-labelled returns are on each project record." />
            </div>
            <div className="grid items-start gap-4 lg:grid-cols-2">
              <RecordCard title="Where your capital sits"><Absent>Not recorded: no close date is stored for a position, so capital cannot be placed by half-year.</Absent></RecordCard>
              <RecordCard title="Country exposure" pill={<Pill tone="accent">By capital committed</Pill>}>
                {exposure.length ? <Bars>{exposure.map(([country, value], index) => <BarRow key={country} label={country} value={`${money(value)} \u00b7 ${(value / committedTotal * 100).toFixed(0)}%`} share={value / committedTotal * 100} fill={seriesClass(index)} />)}</Bars> : <Absent>{NOT_PROVIDED}: no indicated commitment is recorded.</Absent>}
                <Src><b>Computed</b> from your indicated commitments on closed deals.</Src>
              </RecordCard>
            </div>
            <RecordCard title="Your positions">
              <div className="overflow-x-auto"><table className="w-full min-w-[760px] table-fixed border-collapse text-[13px]">
                <colgroup><col /><col className="w-[13%]" /><col className="w-[13%]" /><col className="w-[9%]" /><col className="w-[12%]" /><col className="w-[15%]" /><col className="w-[13%]" /></colgroup>
                <thead><tr className="border-b border-border"><th scope="col" className={TH}>Asset</th><th scope="col" className={TH}>Country</th><th scope="col" className={cn(TH, "text-right")}>Committed</th><th scope="col" className={cn(TH, "text-right")}>Stake</th><th scope="col" className={cn(TH, "text-right")}>Capacity</th><th scope="col" className={TH}>Stage</th><th scope="col" className={cn(TH, "pr-0 text-right")}>Closed</th></tr></thead>
                <tbody>{holdings.map((holding) => <tr key={holding.id} className="border-b border-border last:border-0">
                  <th scope="row" className={cn(TD, "break-words text-left font-normal")}>{holding.publicRef ? <Link to={`/app/projects/${holding.publicRef}`} className="font-medium text-primary hover:underline">{holding.title}</Link> : holding.title}</th>
                  <td className={cn(TD, "text-muted-foreground")}>{holding.country}</td>
                  <td className={cn(TD, NUM)}>{holding.commitment !== null ? money(holding.commitment) : <Absent>{NOT_PROVIDED}</Absent>}</td>
                  <td className={cn(TD, NUM)}>{holding.commitment !== null && holding.capex ? `${(holding.commitment / holding.capex * 100).toFixed(0)}%` : <Absent>{NOT_PROVIDED}</Absent>}</td>
                  <td className={cn(TD, NUM)}>{holding.capacityMw !== null ? `${holding.capacityMw} MW` : <Absent>{NOT_PROVIDED}</Absent>}</td>
                  <td className={TD}>{holding.stage && <Pill className="capitalize">{holding.stage}</Pill>}</td>
                  <td className={cn(TD, "pr-0 text-right")}><Absent>Not recorded</Absent></td>
                </tr>)}</tbody>
              </table></div>
              <Src className="mt-3">Committed is your indicated commitment. Stake is that commitment over <b>developer-stated</b> capex. Capacity is developer-stated. No close date is stored for a position.</Src>
            </RecordCard>
          </>}
        {!holdingsLoading && !holdingsFailed && !carbon.loading && holdings.length > 0 && <FinancedEmissions rows={financed} />}
      </TabsContent>

      <TabsContent value="prospects" className="mt-0 grid gap-4">
        <RecordCard bodyClassName="px-4 pb-4 pt-[15px]">
          <h2 className="mb-[5px] font-display text-[13.5px] font-semibold">Compare before you commit</h2>
          <p className="max-w-[76ch] text-[12.5px] text-muted-foreground">Arithmetic on figures already visible to you, across projects you have not invested in. Nothing on this tab is a position, and nothing leaves it.</p>
          {error ? <p role="alert" className="mt-[15px] text-sm text-destructive">Tracked projects could not be loaded.</p>
            : loading || holdingsLoading ? <p role="status" className="mt-[15px] text-[12.5px] text-muted-foreground">Loading tracked projects...</p>
            : <div className="mt-[15px] flex flex-wrap gap-2">
              {shown.map((p) => <span key={p.id} className="inline-flex items-center gap-2 rounded-full border border-border bg-background py-1.5 pl-[13px] pr-2 text-xs font-medium">{p.title}<button type="button" aria-label={`Remove ${p.title} from the comparison`} onClick={() => setRemoved((v) => [...v, p.id])} className="px-0.5 text-sm leading-none text-muted-foreground hover:text-destructive">&times;</button></span>)}
              {tracked.filter((p) => removed.includes(p.id)).map((p) => <button key={p.id} type="button" onClick={() => setRemoved((v) => v.filter((id) => id !== p.id))} className="rounded-full border border-dashed border-border px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:border-primary hover:text-primary">+ {p.title}</button>)}
              <Link to="/app/opportunities" className="rounded-full border border-dashed border-border px-3.5 py-1.5 text-xs font-medium text-primary hover:border-primary hover:bg-primary/10">+ Add from opportunities</Link>
            </div>}
          {!loading && !error && tracked.length === 0 && <p className="mt-3"><Absent>You are not tracking any project. Add one to your watchlist or send a request from Opportunities.</Absent></p>}
        </RecordCard>

        {shown.length > 0 && <>
          <RecordCard title="Side by side" pill={<Pill>{plural(shown.length, "project", "projects")}{compared.capexCount ? ` \u00b7 ${money(compared.capex)} capex` : ""}</Pill>}>
            <div className="overflow-x-auto"><table className="w-full min-w-[980px] table-fixed border-collapse text-[13px]">
              <colgroup><col /><col className="w-[9%]" /><col className="w-[10%]" /><col className="w-[9%]" /><col className="w-[10%]" /><col className="w-[11%]" /><col className="w-[10%]" /><col className="w-[13%]" /><col className="w-[8%]" /></colgroup>
              <thead><tr className="border-b border-border"><th scope="col" className={TH}>Project</th><th scope="col" className={TH}>Country</th><th scope="col" className={TH}>Stage</th><th scope="col" className={cn(TH, "text-right")}>Capacity</th><th scope="col" className={cn(TH, "text-right")}>Capex</th><th scope="col" className={cn(TH, "text-right")}>Equity sought</th><th scope="col" className={cn(TH, "text-right")}>Min ticket</th><th scope="col" className={cn(TH, "text-right")}>Public support</th><th scope="col" className={cn(TH, "pr-0 text-right")}>Close</th></tr></thead>
              <tbody>{shown.map((p) => <tr key={p.id} className="border-b border-border last:border-0">
                <th scope="row" className={cn(TD, "break-words text-left font-normal")}><Link to={`/app/projects/${p.publicRef}`} className="font-medium text-primary hover:underline">{p.title}</Link><span className="block text-[11px] text-muted-foreground">{ACCESS_STATE_LABEL[p.accessState]}</span></th>
                <td className={cn(TD, "text-muted-foreground")}>{p.country}</td>
                <td className={cn(TD, "capitalize text-muted-foreground")}>{p.stage}</td>
                <td className={cn(TD, NUM)}><Figure project={p} field="capacity" /></td>
                <td className={cn(TD, NUM)}><Figure project={p} field="capex" /></td>
                <td className={cn(TD, NUM)}><Figure project={p} field="equitySought" /></td>
                <td className={cn(TD, NUM)}><Figure project={p} field="minTicket" /></td>
                <td className={cn(TD, "text-right")}>{supportCell(p)}</td>
                <td className={cn(TD, NUM, "pr-0")}>{p.targetCloseQuarter}</td>
              </tr>)}</tbody>
            </table></div>
            <Src className="mt-3"><b>Developer-stated.</b> Figures are bands until the developer accepts your request.{compared.entryFloor !== null ? ` Entry floor across the selection is ${money(compared.entryFloor)}, the largest minimum ticket in it.` : ""}</Src>
          </RecordCard>

          <div className="grid gap-4 lg:grid-cols-3">
            <RecordCard>
              <Reads items={[
                { label: "Aggregate capex", value: compared.capexCount ? money(compared.capex) : NO_EXACT, absent: !compared.capexCount },
                { label: "Equity sought", value: compared.equityCount ? money(compared.equity) : NO_EXACT, absent: !compared.equityCount },
                { label: "Entry floor", value: compared.entryFloor !== null ? money(compared.entryFloor) : NO_EXACT, absent: compared.entryFloor === null },
              ]} />
              <Src>Entry floor is the largest minimum ticket in the selection. Exact capex on {compared.capexCount} of {shown.length}, equity on {compared.equityCount}, ticket on {compared.ticketCount}.</Src>
            </RecordCard>
            <RecordCard>
              <Reads items={[
                { label: "Aggregate capacity", value: compared.capacityCount ? `${compared.capacity.toLocaleString("en-GB")} MW` : NO_EXACT, absent: !compared.capacityCount },
                { label: "Countries", value: new Set(shown.map((p) => p.country)).size },
                ...(comparedClose ? [{ label: "Close window", value: comparedClose.from === comparedClose.to ? comparedClose.from : `${comparedClose.from} to ${comparedClose.to}` }] : []),
              ]} />
              <Src>Exact capacity on {compared.capacityCount} of {shown.length}{comparedClose ? `, target close stated on ${comparedClose.count}` : ""}. Developer-stated.</Src>
            </RecordCard>
            <RecordCard>
              <Reads items={[
                { label: "Public support per EUR of equity", value: support ? `${support.ifAllAwarded.toFixed(1)}\u00d7` : NO_EXACT, absent: !support },
                { label: "Total public support", value: support ? money(support.awarded + support.sought) : NO_EXACT, absent: !support },
              ]} />
              <Src>{funding.loading ? "Checking which records are open to you..." : support ? `${money(support.awarded)} awarded, ${money(support.sought)} applied or intending, against ${money(support.equity)} equity sought on ${plural(support.projects, "project", "projects")}.` : "Public-funding records open once the developer accepts your request."}</Src>
            </RecordCard>
          </div>

          <RecordCard title="Correlated risk" pill={contingent ? <Pill tone="warn">{contingent.pct.toFixed(0)}% of capex contingent</Pill> : undefined}>
            {funding.failed ? <p role="alert" className="text-sm text-destructive">Public-funding records could not be loaded.</p>
              : funding.loading ? <p role="status" className="text-[12.5px] text-muted-foreground">Checking which records are open to you...</p>
              : !contingent ? <Absent>No stated capex is open to you for this selection. Public-funding records open once the developer accepts your request.</Absent>
              : <>
                <Bars><BarRow label="Capex on unawarded public funding" value={`${contingent.pct.toFixed(0)}%`} share={contingent.pct} fill="bg-warning" /></Bars>
                {contingent.byBody.length > 0 && <>
                  <h3 className="mb-[9px] mt-[18px] font-display text-[13.5px] font-semibold">Where that {contingent.pct.toFixed(0)}% sits, by the body that decides</h3>
                  <div className="overflow-x-auto"><table className="w-full min-w-[640px] table-fixed border-collapse text-[13px]">
                    <colgroup><col /><col className="w-[24%]" /><col className="w-[15%]" /><col className="w-[19%]" /><col className="w-[15%]" /></colgroup>
                    <thead><tr className="border-b border-border"><th scope="col" className={TH}>Programme</th><th scope="col" className={TH}>Project</th><th scope="col" className={cn(TH, "text-right")}>Sought</th><th scope="col" className={TH}>State</th><th scope="col" className={cn(TH, "pr-0 text-right")}>Decision due</th></tr></thead>
                    <tbody>{contingent.byBody.flatMap((group) => group.rows.map((row, index) => <tr key={`${group.body}-${row.projectId}-${index}`} className="border-b border-border last:border-0">
                      <th scope="row" className={cn(TD, "break-words text-left font-normal")}>{row.source}<span className="block text-[11px] text-muted-foreground">{bodyLabel(row)}</span></th>
                      <td className={cn(TD, "break-words text-muted-foreground")}>{row.projectLabel}</td>
                      <td className={cn(TD, NUM)}>{row.amount !== null ? money(row.amount) : null}</td>
                      <td className={TD}><Pill tone={row.status === "intending" ? "plain" : "warn"}>{statusLabel(row.status)}</Pill></td>
                      <td className={cn(TD, NUM, "pr-0")}>{row.decisionDate ? new Date(`${row.decisionDate}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", month: "short", year: "numeric" }) : null}</td>
                    </tr>))}</tbody>
                  </table></div>
                </>}
                <Src className="mt-3"><b>Computed:</b> {money(contingent.contingent)} of unawarded public funding over {money(contingent.totalCapex)} developer-stated capex, across {plural(contingent.projects, "project", "projects")} whose records are open to you ({funding.visibleProjects} of {shown.length} selected).{contingent.rowsWithoutAmount ? ` ${plural(contingent.rowsWithoutAmount, "pending line has", "pending lines have")} no stated amount and ${contingent.rowsWithoutAmount === 1 ? "is" : "are"} not counted.` : ""} The deciding body decides.</Src>
              </>}
          </RecordCard>

          <RecordCard title="Country exposure of this selection">
            {comparedCountries.length ? <Bars>{comparedCountries.sort((a, b) => b.value - a.value).map((row, index) => <BarRow key={row.name} label={row.name} value={`${(row.value / comparedCapex * 100).toFixed(0)}%`} share={row.value / comparedCapex * 100} fill={seriesClass(index)} />)}</Bars> : <Absent>{NO_EXACT}: capex is banded until a developer accepts your request.</Absent>}
            <Src>By capex, developer-stated. Covers {compared.capexCount} of {plural(shown.length, "selected project", "selected projects")}.</Src>
          </RecordCard>
        </>}

        <RecordCard title="Bundle builder" pill={<Pill tone="accent">Overview only</Pill>}>
          <p className="mb-3.5 text-[12.5px] text-muted-foreground">Comparing projects and bundling them are different questions, so this carries its own selection.</p>
          {qualificationLoading ? <p role="status" className="text-[12.5px] text-muted-foreground">Checking investment mandate...</p>
            : !qualified ? <div className="space-y-3"><p className="text-[13px]">Complete your investment mandate to build and save bundles.</p><Button size="sm" asChild><Link to="/app/settings#investor">Complete investment mandate</Link></Button></div>
            : <>
            {bundles.length > 0 && <div className="mb-4"><h3 className="mb-1 text-[11px] text-muted-foreground">Saved bundles</h3><ul>{bundles.map((b) => <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-[9px] last:border-0"><div><b className="block text-[13px] font-semibold">{b.name}</b><span className="text-[11.5px] text-muted-foreground">{b.projectIds.length} projects, updated {new Date(b.updated_at).toLocaleDateString("en-GB")}</span></div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => { setSelected(b.projectIds); setEditing(b.id); setName(b.name); setNotes(b.notes ?? ""); }}><FolderOpen className="h-4 w-4" />Open</Button><Button variant="ghost" size="icon" aria-label={`Rename ${b.name}`} onClick={() => setAction({ kind: "rename", id: b.id, name: b.name })}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label={`Delete ${b.name}`} onClick={() => setAction({ kind: "delete", id: b.id, name: b.name })}><Trash2 className="h-4 w-4" /></Button></div></li>)}</ul></div>}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{(["country", "stage", "technology", "instrument"] as const).map((key) => <div key={key}><Label htmlFor={`bundle-${key}`} className="text-[11px] capitalize text-muted-foreground">{key}</Label><Select value={filters[key]} onValueChange={(value) => setFilters((f) => ({ ...f, [key]: value }))}><SelectTrigger id={`bundle-${key}`} className="mt-1 h-9"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All</SelectItem>{[...new Set(projects.flatMap((p) => p[key] ? [p[key]] : []))].sort().map((value) => <SelectItem key={value} value={value}>{value.replaceAll("_", " ")}</SelectItem>)}</SelectContent></Select></div>)}</div>
            {error ? <p role="alert" className="mt-4 text-sm text-destructive">Listings could not be loaded.</p> : loading ? <p role="status" className="mt-4 text-[12.5px] text-muted-foreground">Loading listings...</p> : <div className="mt-3.5 grid gap-[7px] sm:grid-cols-2">{list.map((p) => { const on = selected.includes(p.id); const equity = figure(p, "equitySought"); return <Label key={p.id} className={cn("flex cursor-pointer items-center gap-2.5 rounded-[9px] border bg-card px-3 py-2.5 transition-colors", on ? "border-primary bg-primary/5" : "border-border hover:border-primary/40")}>
              <Checkbox aria-label={`Add ${p.title} to bundle`} checked={on} onCheckedChange={(checked) => setSelected((v) => checked ? [...v, p.id] : v.filter((id) => id !== p.id))} />
              <span className="min-w-0 flex-1 break-words text-[12.5px] font-semibold">{p.title}</span>
              <span className="shrink-0 text-[11px] font-normal text-muted-foreground">{p.country}</span>
              <span className={cn("shrink-0 text-right", equity.absent ? "max-w-[110px] text-[11px] font-normal text-muted-foreground" : "font-display text-xs font-semibold tabular-nums")}>{equity.text}</span>
            </Label>; })}</div>}
            {!loading && !error && !list.length && <p className="mt-3"><Absent>No projects match these filters.</Absent></p>}

            {chosen.length > 0 && <div className="mt-5 grid gap-x-[26px] gap-y-5 lg:grid-cols-2">
              <div className="min-w-0">
                <EquityScale equity={totals.equity} count={totals.equityCount} total={totals.total} />
                <dl className="mt-5 grid grid-cols-2 gap-2.5">{summary.map((item) => <div key={item.label} className="flex min-w-0 flex-col-reverse justify-end rounded-[10px] border border-border bg-background px-3 py-[11px]">
                  <p className="mt-1 text-[10.5px] leading-[1.45] text-muted-foreground">{item.note}</p>
                  <dd className="mt-[5px] break-words font-display text-base font-semibold tracking-[-.022em] tabular-nums">{item.value}</dd>
                  <dt className="text-[9.5px] uppercase leading-[1.5] tracking-[.07em] text-muted-foreground">{item.label}</dt>
                </div>)}</dl>
                {byTechnology.length > 0 && <div className="mt-[18px]"><Caption>Technology, by capacity</Caption><div className="mt-[7px]"><Seg tall parts={byTechnology.map((row, index) => ({ label: row.name, share: row.value, fill: seriesClass(index) }))} label={byTechnology.map((row) => `${row.name} ${row.value} MW`).join(", ")} /></div><Legend parts={byTechnology.map((row, index) => ({ label: row.name, share: row.value, fill: seriesClass(index), value: `${(row.value / techTotal * 100).toFixed(0)}%` }))} /><p className="mt-1.5 text-[11px] text-muted-foreground">{covers(totals.capacityCount, totals.total)}, developer-stated</p></div>}
              </div>
              <ul className="min-w-0 self-start">{facts.map((fact) => <li key={fact.title} className="flex items-start gap-[11px] border-b border-border py-[9px] last:border-0">
                <span aria-hidden="true" className="mt-px flex h-[19px] w-[19px] flex-none items-center justify-center rounded-[5px] bg-muted"><span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" /></span>
                <div className="min-w-0 flex-1"><b className="block text-[12.5px] font-semibold">{fact.title}</b><span className="mt-0.5 block break-words text-[11.5px] text-muted-foreground">{fact.detail}</span></div>
              </li>)}</ul>
            </div>}
            <Src className="mt-[18px]">A bundling overview only. Aggregating projects into a single financial product is done through a bank or an SPV, not by this platform.</Src>
            {chosen.length > 0 && <div className="mt-3.5 flex flex-wrap gap-[9px]"><Button size="sm" onClick={() => { if (!editing) { setName(`Bundle ${new Date().toLocaleDateString("en-GB")}`); setNotes(""); } setSaveOpen(true); }}><Save className="h-4 w-4" />Save bundle</Button><Button size="sm" variant="outline" onClick={exportSelection}><Download className="h-4 w-4" />Export teaser figures</Button><Button size="sm" variant="outline" onClick={() => { setSelected([]); setEditing(null); }}>Clear bundle</Button></div>}
          </>}
        </RecordCard>
      </TabsContent>
    </Tabs>

    <Dialog open={saveOpen} onOpenChange={setSaveOpen}><DialogContent><DialogHeader><DialogTitle>Save bundle</DialogTitle><DialogDescription>Saved privately. Nothing is sent to developers.</DialogDescription></DialogHeader><Label htmlFor="bundle-name">Name</Label><Input id="bundle-name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /><Label htmlFor="bundle-notes">Notes</Label><Textarea id="bundle-notes" value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} /><DialogFooter><Button variant="outline" onClick={() => setSaveOpen(false)}>Cancel</Button><Button onClick={() => void save()} disabled={busy || !name.trim()}>Save</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={Boolean(action)} onOpenChange={(open) => { if (!open) setAction(null); }}><DialogContent><DialogHeader><DialogTitle>{action?.kind === "delete" ? "Delete bundle?" : "Rename bundle"}</DialogTitle><DialogDescription>{action?.kind === "delete" ? "The projects themselves are not affected." : "Change the name of your private bundle."}</DialogDescription></DialogHeader>{action?.kind === "rename" && <Input aria-label="Bundle name" maxLength={120} value={action.name} onChange={(e) => setAction({ ...action, name: e.target.value })} />}<DialogFooter><Button variant="outline" onClick={() => setAction(null)}>Cancel</Button><Button onClick={() => void update()} disabled={busy || !action?.name.trim()}>Confirm</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
