import { useEffect, useMemo, useState } from "react";
import { Download, FolderOpen, Pencil, Save, Trash2 } from "lucide-react";
import { Bar, BarChart, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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

const colors = ["var(--chart-1)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-2)"];
const NOT_PROVIDED = absenceCopy({ kind: "absence", reason: "not_provided" }, "");
const tonnes = (value: number) => `${Math.round(value).toLocaleString("en-GB")} t CO2e`;
const covers = (count: number, total: number) => `Covers ${count} of ${total} selected ${total === 1 ? "project" : "projects"}`;

type Interest = Pick<Tables<"project_interest">, "project_id" | "stage" | "indicated_commitment">;
type OwnedProject = Pick<Tables<"project">, "id" | "title" | "public_ref" | "country_code" | "technology" | "lifecycle_stage">;
type Holding = { id: string; title: string; publicRef: string | null; line: string; commitment: number | null; capex: number | null };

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
        line: project ? [countryName(project.country_code), readable(project.technology), readable(project.lifecycle_stage)].join(" · ") : listing ? [listing.country, listing.technology, listing.stage].join(" · ") : "",
        commitment: interest.indicated_commitment === null ? null : Number(interest.indicated_commitment),
        capex: state.capex.get(interest.project_id) ?? null,
      };
    });
  }, [state, listings]);
  return { holdings, loading: state.loading, failed: state.failed };
}

function FinancedEmissions({ rows }: { rows: { holding: Holding; financed: Financed }[] }) {
  const computed = rows.flatMap((row) => row.financed.kind === "value" ? [{ name: row.holding.title, tonnes: row.financed.tonnes }] : []);
  return <section aria-labelledby="financed-emissions" className="rounded-lg border border-border bg-card p-5">
    <h2 id="financed-emissions" className="font-display text-lg font-semibold">Financed emissions</h2>
    <p className="mt-1 text-sm text-muted-foreground">The share of a project's annual emissions attributable to you, in proportion to your stake.</p>
    {computed.length === 0
      ? <p className="mt-4 text-sm">No holding can be computed yet.</p>
      : <div className="mx-auto mt-4 w-full max-w-2xl" role="img" aria-label={computed.map((row) => `${row.name}: ${tonnes(row.tonnes)} a year`).join("; ")}>
          <ResponsiveContainer width="100%" height={Math.max(120, computed.length * 56)}><BarChart data={computed} layout="vertical" margin={{ left: 16, right: 96 }}>
            <XAxis type="number" domain={[0, "dataMax"]} hide /><YAxis type="category" dataKey="name" width={160} />
            <Tooltip formatter={(value: number) => tonnes(value)} />
            <Bar dataKey="tonnes" fill="var(--chart-1)" isAnimationActive={false}><LabelList dataKey="tonnes" position="right" formatter={(value: number) => tonnes(value)} /></Bar>
          </BarChart></ResponsiveContainer>
        </div>}
    {rows.length > 0 && <ul className="mt-4 divide-y divide-border text-sm">{rows.map(({ holding, financed }) => <li key={holding.id} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <span className="min-w-0 break-words font-semibold">{holding.title}</span>
      {financed.kind === "value"
        ? <span>{tonnes(financed.tonnes)} a year<span className="block text-xs text-muted-foreground">{financed.sharePct.toFixed(1)}% stake ({money(financed.inputs.commitment)} indicated commitment of {money(financed.inputs.capex)} developer-stated capex) of {tonnes(financed.inputs.projectTonnes)} a year, computed with country factors from the DHC Market library.</span></span>
        : <span className="text-muted-foreground">{financedAbsenceCopy(financed.missing)}</span>}
    </li>)}</ul>}
  </section>;
}

/** Equity sought on a fixed scale. The EUR 100M and EUR 200M lines are reference marks only. */
function EquityScale({ equity, count, total }: { equity: number; count: number; total: number }) {
  const max = Math.max(250_000_000, equity * 1.1);
  const at = (value: number) => `${Math.min(100, value / max * 100)}%`;
  return <div>
    <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-semibold">Equity sought</h3><p className="font-display text-2xl font-semibold">{count ? money(equity) : "No exact figures available"}</p></div>
    <div className="relative mt-8 h-3 rounded-full bg-muted" role="img" aria-label={`${count ? money(equity) : "No exact figure"} equity sought, on a scale with reference marks at EUR 100M and EUR 200M`}>
      {count > 0 && <div className="h-full rounded-full bg-primary" style={{ width: at(equity) }} />}
      {[100, 200].map((mark) => <div key={mark} className="absolute -top-6 -bottom-1.5 border-l border-foreground/50" style={{ left: at(mark * 1_000_000) }}><span className="absolute left-1.5 top-0 whitespace-nowrap text-[11px] leading-none text-muted-foreground">EUR {mark}M</span></div>)}
    </div>
    <p className="mt-3 text-xs text-muted-foreground">{covers(count, total)}, developer-stated. EUR 100M and EUR 200M are reference marks on the scale.</p>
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

  return <div className="workspace-container space-y-7">
    <header><h1 className="font-display text-3xl font-semibold">Portfolio</h1><p className="mt-2 text-sm text-muted-foreground">What you hold and what you are tracking. Figures are developer-stated.</p></header>

    <Tabs defaultValue="holdings">
      <TabsList><TabsTrigger value="holdings">Holdings</TabsTrigger><TabsTrigger value="prospects">Prospects</TabsTrigger></TabsList>

      <TabsContent value="holdings" className="mt-5 space-y-6">
        {holdingsFailed ? <p role="alert" className="text-sm text-destructive">Your holdings could not be loaded.</p>
          : holdingsLoading ? <p role="status" className="text-sm text-muted-foreground">Loading your holdings...</p>
          : holdings.length === 0 ? <p className="text-sm">You hold no projects yet. A project appears here once a deal with a developer introduced here is closed.</p>
          : <Table>
              <TableHeader><TableRow><TableHead>Project</TableHead><TableHead>Indicated commitment</TableHead><TableHead>Capex, developer-stated</TableHead><TableHead><span className="sr-only">Record</span></TableHead></TableRow></TableHeader>
              <TableBody>{holdings.map((holding) => <TableRow key={holding.id}>
                <TableCell><p className="font-semibold">{holding.title}</p>{holding.line && <p className="text-xs text-muted-foreground">{holding.line}</p>}</TableCell>
                <TableCell>{holding.commitment !== null ? money(holding.commitment) : <span className="text-muted-foreground">{NOT_PROVIDED}</span>}</TableCell>
                <TableCell>{holding.capex !== null ? money(holding.capex) : <span className="text-muted-foreground">{NOT_PROVIDED}</span>}</TableCell>
                <TableCell className="text-right">{holding.publicRef && <Button variant="outline" size="sm" asChild><Link to={`/app/projects/${holding.publicRef}`}>Open record</Link></Button>}</TableCell>
              </TableRow>)}</TableBody>
            </Table>}
        {!holdingsLoading && !holdingsFailed && !carbon.loading && <FinancedEmissions rows={financed} />}
      </TabsContent>

      <TabsContent value="prospects" className="mt-5 space-y-6">
        {error ? <p role="alert" className="text-sm text-destructive">Tracked projects could not be loaded.</p>
          : loading || holdingsLoading ? <p role="status" className="text-sm text-muted-foreground">Loading tracked projects...</p>
          : tracked.length === 0 ? <div className="space-y-3"><p className="text-sm">You are not tracking any project. Add one to your watchlist or send a request from Opportunities.</p><Button variant="outline" asChild><Link to="/app/opportunities">Open Opportunities</Link></Button></div>
          : <ul className="divide-y divide-border border-y border-border">{tracked.map((p) => <li key={p.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
              <Checkbox className="mt-1" aria-label={`Compare ${p.title}`} checked={compare.includes(p.id)} onCheckedChange={(checked) => setCompare((v) => checked ? [...v, p.id] : v.filter((id) => id !== p.id))} />
              <div className="min-w-0">
                <p className="break-words font-semibold">{p.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{p.country} · {p.technology} · {p.stage}</p>
                <p className="mt-1 text-sm">{figure(p, "capacity")} · {figure(p, "capex")} · Minimum ticket: {figure(p, "minTicket")}</p>
                <p className="mt-1 text-xs text-muted-foreground">{ACCESS_STATE_LABEL[p.accessState]}{p.watchlisted ? " · On your watchlist" : ""}</p>
              </div>
              <Button variant="outline" size="sm" asChild className="col-start-2 justify-self-start sm:col-start-3"><Link to={`/app/projects/${p.publicRef}`}>Open record</Link></Button>
            </li>)}</ul>}
        {compared.length === 1 && <p className="text-sm text-muted-foreground">Tick a second project to compare.</p>}
        {compared.length >= 2 && <section aria-labelledby="compare-heading">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 id="compare-heading" className="font-display text-lg font-semibold">Comparison</h2><Button variant="ghost" size="sm" onClick={() => setCompare([])}>Clear comparison</Button></div>
          <Table>
            <TableHeader><TableRow><TableHead /> {compared.map((p) => <TableHead key={p.id}>{p.title}</TableHead>)}</TableRow></TableHeader>
            <TableBody>{([
              ["Country", (p: ProjectListing) => p.country], ["Technology", (p: ProjectListing) => p.technology], ["Stage", (p: ProjectListing) => p.stage],
              ["Capacity", (p: ProjectListing) => figure(p, "capacity")], ["Capex", (p: ProjectListing) => figure(p, "capex")], ["Minimum ticket", (p: ProjectListing) => figure(p, "minTicket")],
              ["Access", (p: ProjectListing) => ACCESS_STATE_LABEL[p.accessState]],
            ] as const).map(([label, read]) => <TableRow key={label}><TableHead scope="row">{label}</TableHead>{compared.map((p) => <TableCell key={p.id}>{read(p)}</TableCell>)}</TableRow>)}</TableBody>
          </Table>
        </section>}
      </TabsContent>
    </Tabs>

    <section aria-labelledby="bundle-heading" className="space-y-6 border-t border-border pt-6">
      <div><h2 id="bundle-heading" className="font-display text-xl font-semibold">Bundle</h2><p className="mt-1 text-sm text-muted-foreground">This is a bundling overview. Aggregating projects into a single financial product is done through a bank or an SPV, not by this platform.</p></div>
      {qualificationLoading ? <p role="status" className="text-sm text-muted-foreground">Checking investment mandate...</p>
        : !qualified ? <div className="space-y-3"><p className="text-sm">Complete your investment mandate to build and save bundles.</p><Button asChild><Link to="/app/settings#investor">Complete investment mandate</Link></Button></div>
        : <>
        {bundles.length > 0 && <div><h3 className="mb-2 font-semibold">Saved bundles</h3><ul className="divide-y divide-border">{bundles.map((b) => <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-semibold">{b.name}</p><p className="text-xs text-muted-foreground">{b.projectIds.length} projects, updated {new Date(b.updated_at).toLocaleDateString("en-GB")}</p></div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => { setSelected(b.projectIds); setEditing(b.id); setName(b.name); setNotes(b.notes ?? ""); }}><FolderOpen className="h-4 w-4" />Open</Button><Button variant="ghost" size="icon" aria-label={`Rename ${b.name}`} onClick={() => setAction({ kind: "rename", id: b.id, name: b.name })}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="icon" aria-label={`Delete ${b.name}`} onClick={() => setAction({ kind: "delete", id: b.id, name: b.name })}><Trash2 className="h-4 w-4" /></Button></div></li>)}</ul></div>}

        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h3 className="font-semibold">Projects in this bundle</h3><span className="text-sm text-muted-foreground">{selected.length} selected</span></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{(["country", "stage", "technology", "instrument"] as const).map((key) => <div key={key}><Label htmlFor={`bundle-${key}`} className="capitalize">{key}</Label><Select value={filters[key]} onValueChange={(value) => setFilters((f) => ({ ...f, [key]: value }))}><SelectTrigger id={`bundle-${key}`} className="mt-2"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All</SelectItem>{[...new Set(projects.flatMap((p) => p[key] ? [p[key]] : []))].sort().map((value) => <SelectItem key={value} value={value}>{value.replaceAll("_", " ")}</SelectItem>)}</SelectContent></Select></div>)}</div>
          {error ? <p role="alert" className="mt-4 text-sm text-destructive">Listings could not be loaded.</p> : loading ? <p role="status" className="mt-4 text-sm text-muted-foreground">Loading listings...</p> : <div className="mt-2 divide-y divide-border">{list.map((p) => <Label key={p.id} className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] gap-3 py-3"><Checkbox aria-label={`Add ${p.title} to bundle`} checked={selected.includes(p.id)} onCheckedChange={(checked) => setSelected((v) => checked ? [...v, p.id] : v.filter((id) => id !== p.id))} /><div className="min-w-0"><p className="break-words font-semibold">{p.title}</p><p className="mt-1 text-xs font-normal text-muted-foreground">{p.country} · {p.stage} · {p.technology}</p><p className="mt-1 text-sm font-normal">{figure(p, "capacity")} · {figure(p, "capex")}</p>{p.financialAsOf && <p className="mt-1 text-xs font-normal text-muted-foreground">Developer-stated, as of {p.financialAsOf}</p>}</div></Label>)}</div>}
          {!loading && !error && !list.length && <p className="mt-4 text-sm text-muted-foreground">No projects match these filters.</p>}
        </div>

        {chosen.length > 0 && <div className="space-y-6 rounded-lg border border-border bg-card p-5">
          <EquityScale equity={totals.equity} count={totals.equityCount} total={totals.total} />
          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">{summary.map((item) => <div key={item.label} className="min-w-0"><dt className="text-xs text-muted-foreground">{item.label}</dt><dd className="mt-1 font-display text-xl font-semibold">{item.value}</dd><p className="mt-1 text-xs text-muted-foreground">{item.note}</p></div>)}</dl>
          {(byCountry.length > 0 || byTechnology.length > 0) && <div className="grid gap-6 lg:grid-cols-2">
            {byCountry.length > 0 && <div><h3 className="font-semibold">Capex by country</h3><p className="text-xs text-muted-foreground">{covers(totals.capexCount, totals.total)}, developer-stated</p><ResponsiveContainer width="100%" height={260}><PieChart><Pie data={byCountry} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} label={({ name, percent }) => `${name}: ${Math.round((percent ?? 0) * 100)}%`}>{byCountry.map((p, i) => <Cell key={p.name} fill={colors[i % colors.length]} />)}</Pie><Tooltip formatter={(value) => money(Number(value))} /></PieChart></ResponsiveContainer></div>}
            {byTechnology.length > 0 && <div><h3 className="font-semibold">Capacity by technology</h3><p className="text-xs text-muted-foreground">{covers(totals.capacityCount, totals.total)}, developer-stated</p><ResponsiveContainer width="100%" height={260}><BarChart data={byTechnology}><XAxis dataKey="name" /><YAxis unit=" MW" /><Tooltip /><Bar dataKey="value">{byTechnology.map((p, i) => <Cell key={p.name} fill={colors[i % colors.length]} />)}</Bar></BarChart></ResponsiveContainer></div>}
          </div>}
          <div className="flex flex-wrap gap-3"><Button onClick={() => { if (!editing) { setName(`Bundle ${new Date().toLocaleDateString("en-GB")}`); setNotes(""); } setSaveOpen(true); }}><Save className="h-4 w-4" />Save bundle</Button><Button variant="outline" onClick={exportSelection}><Download className="h-4 w-4" />Export teaser figures</Button><Button variant="outline" onClick={() => { setSelected([]); setEditing(null); }}>Clear bundle</Button></div>
        </div>}

        {chosen.length > 0 && <div className="space-y-4"><div><h3 className="font-semibold">Correlated public-funding risk</h3><p className="mt-1 text-xs text-muted-foreground">{funding.loading ? "Checking which records are open to you..." : `${funding.visibleProjects} of ${chosen.length} selected ${chosen.length === 1 ? "project has" : "projects have"} public-funding records open to you.`}</p></div>{funding.failed ? <p role="alert" className="text-sm text-destructive">Public-funding records could not be loaded.</p> : funding.loading ? null : <div className="grid gap-4 lg:grid-cols-2"><ContingentCapexPanel rows={funding.rows} capexByProject={funding.capexByProject} scope="Selected projects whose records are open to you" /><SupportPerEquityPanel rows={funding.rows} equityByProject={equityByProject} /></div>}</div>}
      </>}
    </section>

    <Dialog open={saveOpen} onOpenChange={setSaveOpen}><DialogContent><DialogHeader><DialogTitle>Save bundle</DialogTitle><DialogDescription>Saved privately. Nothing is sent to developers.</DialogDescription></DialogHeader><Label htmlFor="bundle-name">Name</Label><Input id="bundle-name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /><Label htmlFor="bundle-notes">Notes</Label><Textarea id="bundle-notes" value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} /><DialogFooter><Button variant="outline" onClick={() => setSaveOpen(false)}>Cancel</Button><Button onClick={() => void save()} disabled={busy || !name.trim()}>Save</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={Boolean(action)} onOpenChange={(open) => { if (!open) setAction(null); }}><DialogContent><DialogHeader><DialogTitle>{action?.kind === "delete" ? "Delete bundle?" : "Rename bundle"}</DialogTitle><DialogDescription>{action?.kind === "delete" ? "The projects themselves are not affected." : "Change the name of your private bundle."}</DialogDescription></DialogHeader>{action?.kind === "rename" && <Input aria-label="Bundle name" maxLength={120} value={action.name} onChange={(e) => setAction({ ...action, name: e.target.value })} />}<DialogFooter><Button variant="outline" onClick={() => setAction(null)}>Cancel</Button><Button onClick={() => void update()} disabled={busy || !action?.name.trim()}>Confirm</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
