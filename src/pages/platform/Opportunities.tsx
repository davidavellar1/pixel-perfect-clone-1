import { useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Skeleton } from "@/components/ui/skeleton";
import ProjectCard from "@/components/project/ProjectCard";
import { useProjectListings } from "@/hooks/useProjectListings";
import { STAGES, STAGE_LABELS } from "@/lib/submission/stageSchema";
import { filterOpportunities, NO_FILTERS, resultSummary, type OpportunityFilters } from "@/lib/opportunityCard";

function SelectFilter({ label, value, setValue, options }: { label: string; value: string; setValue: (value: string) => void; options: string[] }) {
  const id = useId();
  return <div className="min-w-0 space-y-1.5">
    <Label htmlFor={id} className="text-xs text-muted-foreground">{label}</Label>
    <Select value={value} onValueChange={setValue}><SelectTrigger id={id}><SelectValue /></SelectTrigger><SelectContent>
      <SelectItem value="all">All</SelectItem>{options.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
    </SelectContent></Select>
  </div>;
}
const SELECTS = [["country", "Country"], ["technology", "Technology"], ["capacityBand", "Capacity"], ["minTicketBand", "Minimum ticket"]] as const;

export default function Opportunities() {
  const { projects, loading, error } = useProjectListings();
  const [filters, setFilters] = useState<OpportunityFilters>(NO_FILTERS);
  const filtered = useMemo(() => filterOpportunities(projects, filters), [projects, filters]);
  const options = (key: (typeof SELECTS)[number][0]) => [...new Set(projects.map((project) => project[key]).filter((value): value is string => Boolean(value)))].sort();
  const filtering = Object.values(filters).some((value) => value !== "all");
  return <div className="workspace-container space-y-6">
    <header><h1 className="font-display text-3xl font-semibold">Opportunities</h1><p className="mt-2 text-sm text-muted-foreground">Compare live district heating and cooling projects across Europe.</p></header>
    <section aria-label="Filter opportunities" className="border-y border-border py-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SELECTS.map(([key, label]) => <SelectFilter key={key} label={label} value={filters[key]} setValue={(value) => setFilters((current) => ({ ...current, [key]: value }))} options={options(key)} />)}
      </div>
      <div className="mt-4 space-y-1.5">
        <p id="stage-filter" className="text-xs text-muted-foreground">Stage</p>
        <ToggleGroup type="single" variant="outline" size="sm" aria-labelledby="stage-filter" className="flex-wrap justify-start" value={filters.stage} onValueChange={(value) => { if (value) setFilters((current) => ({ ...current, stage: value })); }}>
          <ToggleGroupItem value="all">All stages</ToggleGroupItem>
          {STAGES.map((stage) => <ToggleGroupItem key={stage} value={stage}>{STAGE_LABELS[stage]}</ToggleGroupItem>)}
        </ToggleGroup>
      </div>
    </section>
    <p role="status" className="text-right text-sm text-muted-foreground">{loading || error ? "" : resultSummary(filtered)}</p>
    {error ? <p role="alert">Could not load opportunities.</p> : <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {loading ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-96 w-full rounded-lg" />) : filtered.map((project) => <ProjectCard key={project.id} project={project} context="app" />)}
    </div>}
    {!loading && !error && !filtered.length && <div className="py-12 text-center">
      <p className="text-sm text-muted-foreground">{filtering ? "No opportunities match these filters." : "No projects are listed yet."}</p>
      {filtering && <Button variant="outline" className="mt-3" onClick={() => setFilters(NO_FILTERS)}>Clear filters</Button>}
    </div>}
  </div>;
}
