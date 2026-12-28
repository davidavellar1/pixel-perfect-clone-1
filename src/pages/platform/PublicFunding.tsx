import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import ContactRequestDialog from "@/components/platform/ContactRequestDialog";
import { Building2, Check, ChevronDown, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import FundingInstitutions, { FundingSummaryTiles } from "@/components/platform/FundingInstitutions";
import { cn } from "@/lib/utils";
import {
  APPLICANT_LABEL,
  COUNTRY_NAMES,
  INSTRUMENT_LABEL,
  dateOf,
  formatEur,
  humanize,
  isEuWide,
  isLive,
  nearestOpenDeadline,
  programmeFit,
  useFundingCatalogue,
  useOwnProjects,
  type FitResult,
  type FitRow,
  type FundingEntry,
  type Institution,
  type OwnProject,
  type ProgrammeFit,
} from "@/lib/funding";

type GroupBy = "institution" | "instrument" | "country" | "none";
const GROUPS: { value: GroupBy; label: string }[] = [
  { value: "institution", label: "Institution" },
  { value: "instrument", label: "Instrument" },
  { value: "country", label: "Country" },
  { value: "none", label: "None" },
];

const instrumentLabel = (v: string) => INSTRUMENT_LABEL[v] || humanize(v);
const countryLabel = (v: string) => COUNTRY_NAMES[v] || v;
const programmeName = (e: FundingEntry) => e.name_en || e.name;

type CriterionRow = Pick<FitRow, "label" | "requires"> & Partial<Pick<FitRow, "projectIs" | "result" | "note">>;

const RESULT_LABEL: Record<FitResult, string> = {
  match: "Matches",
  no_match: "Does not match",
  not_assessable: "Not assessable",
};

const groupKeys = (entry: FundingEntry, by: GroupBy): string[] => {
  if (by === "institution") return [entry.administering_body];
  if (by === "instrument")
    return entry.instrument_types.length ? entry.instrument_types.map(instrumentLabel) : ["Instrument not recorded"];
  if (by === "country") {
    if (isEuWide(entry)) return ["EU-wide"];
    return entry.country_codes.length ? entry.country_codes.map(countryLabel) : ["Country not recorded"];
  }
  return [""];
};

const Meta = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="min-w-0">
    <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
    <dd className="mt-0.5 text-[13px] font-medium text-foreground">{children}</dd>
  </div>
);

const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <dt className="text-xs font-semibold text-foreground">{label}</dt>
    <dd className="mt-1 text-sm leading-6 text-muted-foreground">{children}</dd>
  </div>
);

const ProgrammeRow = ({
  entry,
  fit,
  project,
  expanded,
  onToggle,
  onContact,
}: {
  entry: FundingEntry;
  fit: ProgrammeFit | null;
  project: OwnProject | null;
  expanded: boolean;
  onToggle: () => void;
  onContact: () => void;
}) => {
  const deadline = nearestOpenDeadline(entry);
  const panelId = `programme-${entry.id}`;
  const amounts: [string, string][] = [];
  if (entry.max_aid_pct != null) amounts.push(["Maximum aid", `${Number(entry.max_aid_pct)}%`]);
  if (entry.min_amount_eur != null) amounts.push(["Minimum amount", formatEur(Number(entry.min_amount_eur))]);
  if (entry.max_amount_eur != null) amounts.push(["Maximum amount", formatEur(Number(entry.max_amount_eur))]);
  if (entry.budget_eur != null) amounts.push(["Programme budget", formatEur(Number(entry.budget_eur))]);
  if (entry.budget_note) amounts.push(["Budget note", entry.budget_note]);

  return (
    <article className="min-w-0 rounded-lg border border-border bg-card">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-4 rounded-lg p-5 text-left transition-colors hover:bg-muted/40 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:p-6"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h3 className="font-display text-lg font-semibold text-foreground">{programmeName(entry)}</h3>
            <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground/75">
              {entry.administering_body}
            </span>
          </div>
          {entry.summary && (
            <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{entry.summary}</p>
          )}
          {entry.instrument_types.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {entry.instrument_types.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-primary"
                >
                  {instrumentLabel(t)}
                </span>
              ))}
            </div>
          )}
        </div>
        <ChevronDown
          aria-hidden
          className={cn("mt-1 h-5 w-5 shrink-0 text-muted-foreground transition-transform", expanded && "rotate-180")}
        />
        {(fit || entry.max_aid_pct != null || entry.application_mode || deadline) && (
          <dl className="col-span-2 flex flex-wrap items-start gap-x-8 gap-y-3 border-t border-border pt-4">
            {fit && (
              <Badge variant="outline" className="self-center">
                Fits {fit.matched} of {fit.total}
              </Badge>
            )}
            {entry.max_aid_pct != null && (
              <Meta label={entry.amount_basis ? humanize(entry.amount_basis) : "Maximum aid"}>
                Up to {Number(entry.max_aid_pct)}%
              </Meta>
            )}
            {entry.application_mode && <Meta label="Application">{humanize(entry.application_mode)}</Meta>}
            {deadline && <Meta label="Next deadline">{dateOf(deadline)}</Meta>}
          </dl>
        )}
      </button>

      {expanded && (
        <div id={panelId} className="grid gap-8 border-t border-border p-5 sm:p-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Criterion</TableHead>
                  <TableHead>Programme requires</TableHead>
                  {fit && <TableHead>Your project</TableHead>}
                  {fit && <TableHead>Match</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {((fit?.rows as CriterionRow[] | undefined) ?? requirementRows(entry)).map((row) => (
                  <TableRow key={row.label}>
                    <TableCell className="font-medium">{row.label}</TableCell>
                    <TableCell className="text-muted-foreground">{row.requires}</TableCell>
                    {row.result && (
                      <>
                        <TableCell className="text-muted-foreground">{row.projectIs}</TableCell>
                        <TableCell
                          className={cn(
                            "font-medium",
                            row.result === "match" && "text-success",
                            row.result === "no_match" && "text-destructive",
                            row.result === "not_assessable" && "text-muted-foreground",
                          )}
                        >
                          {RESULT_LABEL[row.result]}
                          {row.note && (
                            <span className="mt-1 block text-xs font-normal text-muted-foreground">{row.note}</span>
                          )}
                        </TableCell>
                      </>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {fit && project && (
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                Computed from the programme record against your project record. Indicative. The eligibility
                decision belongs to the awarding body.
              </p>
            )}
          </div>

          <div className="min-w-0 space-y-5">
            <dl className="space-y-4">
              {entry.state_aid_basis && <Fact label="State aid basis">{entry.state_aid_basis}</Fact>}
              {entry.cumulation && <Fact label="Cumulation">{entry.cumulation}</Fact>}
              {entry.key_conditions.length > 0 && (
                <Fact label="Key conditions">
                  <ul className="list-disc space-y-1 pl-5">
                    {entry.key_conditions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </Fact>
              )}
              {amounts.length > 0 && (
                <Fact label={entry.amount_basis ? `Amounts (${humanize(entry.amount_basis).toLowerCase()})` : "Amounts"}>
                  <ul className="space-y-1">
                    {amounts.map(([label, value]) => (
                      <li key={label}>
                        {label}: <span className="font-medium text-foreground">{value}</span>
                      </li>
                    ))}
                  </ul>
                </Fact>
              )}
            </dl>
            <p className="text-xs text-muted-foreground">
              Awarded by {entry.administering_body}. Verified {dateOf(entry.last_verified_at)}.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {entry.official_url && (
                <Button asChild>
                  <a href={entry.official_url} target="_blank" rel="noopener noreferrer">
                    Official programme page <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              )}
              <Button variant="outline" onClick={onContact}>
                Request contact
              </Button>
              <Link
                to={`/app/public-funding/${entry.slug}`}
                className="text-sm font-medium text-accent hover:underline"
              >
                Full record
              </Link>
            </div>
          </div>
        </div>
      )}
    </article>
  );
};

/** Requirement-only rows for a viewer with no project to compare against. */
const requirementRows = (entry: FundingEntry): CriterionRow[] => {
  const list = (values: string[] | null, show: (v: string) => string) =>
    values?.length ? values.map(show).join(", ") : "No restriction";
  return [
    {
      label: "Country",
      requires: isEuWide(entry) ? "EU-wide" : list(entry.country_codes, countryLabel),
    },
    { label: "Stage", requires: list(entry.stages, humanize) },
    { label: "Technology", requires: list(entry.technologies, humanize) },
    { label: "Project type", requires: list(entry.project_types, humanize) },
    { label: "Applicant type", requires: list(entry.applicant_types, (v) => APPLICANT_LABEL[v] || humanize(v)) },
  ];
};

const PublicFunding = () => {
  const { entries: catalogue, loading } = useFundingCatalogue();
  const { projects } = useOwnProjects();
  const [contact, setContact] = useState<FundingEntry | null>(null);
  const [coverage, setCoverage] = useState<{ scope: string; status: string }[]>([]);
  useEffect(() => {
    void supabase
      .from("funding_coverage")
      .select("scope,status")
      .then(({ data }) => setCoverage(data ?? []));
  }, []);

  const [projectId, setProjectId] = useState<string | null>(null);
  const [fitChoice, setFitChoice] = useState<boolean | null>(null);
  const [country, setCountry] = useState("all");
  const [instrument, setInstrument] = useState("all");
  const [mode, setMode] = useState("all");
  const [groupBy, setGroupBy] = useState<GroupBy>("institution");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [tab, setTab] = useState("institutions");
  const [institution, setInstitution] = useState<Institution | null>(null);
  const showInstitution = (selected: Institution) => {
    setInstitution(selected);
    setFitChoice(false);
    setTab("programmes");
  };

  const entries = useMemo(() => catalogue.filter(isLive), [catalogue]);
  const project = projects.find((p) => p.id === projectId) ?? projects[0] ?? null;
  const fitOnly = project ? (fitChoice ?? true) : false;

  const options = useMemo(() => {
    const uniq = (values: string[]) => [...new Set(values)];
    return {
      countries: uniq(entries.flatMap((e) => e.country_codes)).sort((a, b) =>
        countryLabel(a).localeCompare(countryLabel(b)),
      ),
      instruments: uniq(entries.flatMap((e) => e.instrument_types)).sort((a, b) =>
        instrumentLabel(a).localeCompare(instrumentLabel(b)),
      ),
      modes: uniq(entries.flatMap((e) => (e.application_mode ? [e.application_mode] : []))).sort(),
    };
  }, [entries]);

  const fitById = useMemo(
    () => new Map(project ? entries.map((e) => [e.id, programmeFit(e, project)] as const) : []),
    [entries, project],
  );
  const meetsAll = (e: FundingEntry) => fitById.get(e.id)?.failed === 0;
  const meetingCount = entries.filter(meetsAll).length;
  const unassessed = project
    ? [...fitById.values()].some((fit) => fit.rows.some((row) => row.result === "not_assessable"))
    : false;

  const visible = useMemo(
    () =>
      entries
        .filter((e) => {
          if (institution && e.institution_id !== institution.id) return false;
          if (fitOnly && fitById.get(e.id)?.failed !== 0) return false;
          if (country !== "all" && !e.country_codes.includes(country)) return false;
          if (instrument !== "all" && !e.instrument_types.includes(instrument)) return false;
          if (mode !== "all" && e.application_mode !== mode) return false;
          return true;
        })
        .sort(
          (a, b) =>
            (fitById.get(b.id)?.matched ?? 0) - (fitById.get(a.id)?.matched ?? 0) ||
            programmeName(a).localeCompare(programmeName(b)),
        ),
    [entries, institution, fitOnly, fitById, country, instrument, mode],
  );

  const groups = useMemo(() => {
    const map = new Map<string, FundingEntry[]>();
    for (const entry of visible)
      for (const key of groupKeys(entry, groupBy)) map.set(key, [...(map.get(key) ?? []), entry]);
    const list = [...map].map(([label, items]) => ({ label, items }));
    return groupBy === "none" ? list : list.sort((a, b) => a.label.localeCompare(b.label));
  }, [visible, groupBy]);

  const lastUpdated = entries.reduce<string | null>(
    (max, e) => (!max || e.last_verified_at > max ? e.last_verified_at : max),
    null,
  );
  const notStarted = coverage.filter((row) => row.status === "not_started");
  const reset = () => {
    setFitChoice(false);
    setInstitution(null);
    setCountry("all");
    setInstrument("all");
    setMode("all");
  };

  return (
    <div className="max-w-workspace min-w-0 space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold text-foreground">
          Public Funding &amp; Blended Finance
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          Public co-financing instruments that de-risk DHC projects and lower the cost of private
          capital.
        </p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent">
          <Check className="h-3.5 w-3.5" />
          Free for developers and investors - no platform fee on public funding
        </div>
      </header>

      <section className="flex items-center gap-5 rounded-lg bg-primary px-5 py-6 text-primary-foreground sm:px-7">
        <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary-foreground/10 sm:flex">
          <Building2 className="h-6 w-6 text-primary-foreground/80" />
        </div>
        <div className="min-w-0">
          <h2 className="font-display text-xl font-semibold">
            Public capital is often the first door - and the one that unlocks the rest.
          </h2>
          <p className="mt-1.5 max-w-4xl text-sm leading-6 text-primary-foreground/75">
            Grants, guarantees, and concessional debt absorb early-stage and first-loss risk, making
            a project investable for private capital. Browse the programmes below and check the
            indicative fit against your project. Applications go directly to the funding body.
          </p>
        </div>
      </section>

      {!loading && entries.length > 0 && <FundingSummaryTiles entries={entries} />}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="institutions">Institutions</TabsTrigger>
          <TabsTrigger value="programmes">Programmes</TabsTrigger>
        </TabsList>
        <TabsContent value="institutions" className="mt-6">
          {loading ? (
            <Skeleton className="h-[170px] rounded-lg" />
          ) : entries.length ? (
            <FundingInstitutions entries={entries} onSelect={showInstitution} />
          ) : (
            <div className="rounded-lg border border-dashed border-border bg-card py-16 text-center">
              <p className="font-display font-semibold text-foreground">
                The funding catalogue is being built - check back soon.
              </p>
            </div>
          )}
        </TabsContent>
        <TabsContent value="programmes" className="mt-6 space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-lg border border-border bg-card p-4">
          {project && (
            <div className="flex items-center gap-2">
              <Checkbox
                id="fit-only"
                checked={fitOnly}
                onCheckedChange={(value) => setFitChoice(value === true)}
              />
              <Label htmlFor="fit-only" className="text-sm">
                Only what fits my project
              </Label>
            </div>
          )}
          {project && projects.length > 1 && (
            <Select value={project.id} onValueChange={setProjectId}>
              <SelectTrigger aria-label="Project" className="h-10 w-full bg-card sm:w-[220px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Select value={country} onValueChange={setCountry}>
            <SelectTrigger aria-label="Country" className="h-10 w-full bg-card sm:w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All countries</SelectItem>
              {options.countries.map((v) => (
                <SelectItem key={v} value={v}>
                  {countryLabel(v)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={instrument} onValueChange={setInstrument}>
            <SelectTrigger aria-label="Instrument type" className="h-10 w-full bg-card sm:w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All instrument types</SelectItem>
              {options.instruments.map((v) => (
                <SelectItem key={v} value={v}>
                  {instrumentLabel(v)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={mode} onValueChange={setMode}>
            <SelectTrigger aria-label="Application mode" className="h-10 w-full bg-card sm:w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All application modes</SelectItem>
              {options.modes.map((v) => (
                <SelectItem key={v} value={v}>
                  {humanize(v)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <span id="group-by-label" className="text-sm text-muted-foreground">
              Group by
            </span>
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              aria-labelledby="group-by-label"
              value={groupBy}
              onValueChange={(value) => value && setGroupBy(value as GroupBy)}
              className="flex-wrap justify-start"
            >
              {GROUPS.map((g) => (
                <ToggleGroupItem key={g.value} value={g.value}>
                  {g.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </div>
        {institution && (
          <p className="text-sm text-foreground" data-testid="institution-filter">
            Showing programmes awarded by {institution.name}.{" "}
            <Button variant="link" className="h-auto p-0" onClick={() => setInstitution(null)}>
              Show all institutions
            </Button>
          </p>
        )}
        {!loading && entries.length > 0 && (
          <p className="text-sm text-foreground" data-testid="funding-count">
            {project
              ? `${meetingCount} of ${entries.length} programmes meet every criterion of ${project.title}`
              : `${entries.length} programmes in the library`}
            {project && unassessed && (
              <span className="text-muted-foreground">
                {" "}
                - applicant type is not assessable where marked and is not counted as met.
              </span>
            )}
          </p>
        )}
        {notStarted.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Coverage not yet started: {notStarted.map((row) => COUNTRY_NAMES[row.scope] ?? row.scope).join(", ")}.
            An empty market is not evidence that no funding is available.
          </p>
        )}
        <p className="text-xs leading-5 text-muted-foreground">
          Indicative information from official sources, checked regularly. Always confirm criteria
          and deadlines on the official page.
          {lastUpdated && ` Catalogue updated ${dateOf(lastUpdated)}.`}
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[170px] rounded-lg" />
          ))}
        </div>
      ) : !entries.length ? (
        <div className="rounded-lg border border-dashed border-border bg-card py-16 text-center">
          <p className="font-display font-semibold text-foreground">
            The funding catalogue is being built - check back soon.
          </p>
        </div>
      ) : visible.length ? (
        <div className="space-y-8">
          {groups.map((group) => (
            <section key={group.label} className="space-y-3">
              {groupBy !== "none" && (
                <h2 className="flex items-baseline gap-2 font-display text-base font-semibold text-foreground">
                  {group.label}
                  <span className="text-xs font-normal text-muted-foreground">
                    {group.items.length} {group.items.length === 1 ? "programme" : "programmes"}
                  </span>
                </h2>
              )}
              {group.items.map((entry) => {
                const rowKey = `${group.label}:${entry.id}`;
                return (
                  <ProgrammeRow
                    key={rowKey}
                    entry={entry}
                    fit={fitById.get(entry.id) ?? null}
                    project={project}
                    expanded={expanded === rowKey}
                    onToggle={() => setExpanded((current) => (current === rowKey ? null : rowKey))}
                    onContact={() => setContact(entry)}
                  />
                );
              })}
            </section>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border bg-card py-16 text-center">
          <p className="font-display font-semibold text-foreground">No programmes match these filters</p>
          <Button variant="outline" className="mt-4" onClick={reset}>
            Clear filters
          </Button>
        </div>
      )}

        </TabsContent>
      </Tabs>

      {contact && (
        <ContactRequestDialog
          target={{ id: contact.id, name: contact.name, kind: "funding" }}
          close={() => setContact(null)}
        />
      )}
    </div>
  );
};

export default PublicFunding;
