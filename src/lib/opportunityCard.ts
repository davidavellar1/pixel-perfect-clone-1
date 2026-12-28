import { absenceCopy, resolveProjectField, stageName } from "./projectAbsence";

/** The wizard stage behind a displayed stage label such as "Ready To Build". */
export const stageKey = (stage: string) => stageName(stage.trim().toLowerCase().replace(/\s+/g, "_"));

export type CardStat = { text: string; absent: boolean };

/** A card figure, or the typed absence for its question at this stage. Never a dash, a zero or a placeholder. */
export function cardStat(fieldKey: string, stage: string, value: string | null | undefined): CardStat {
  const resolved = resolveProjectField(fieldKey, stageKey(stage), value?.trim() || null);
  return resolved.kind === "value" ? { text: resolved.value, absent: false } : { text: absenceCopy(resolved, stageKey(stage)), absent: true };
}

const LADDER_KEY = "offtake_ladder.load_pct";
const LADDER_STAGES = ["feasibility", "development", "construction"];

/** Offtake committed, percent of design load. The ladder is asked from feasibility to construction only. */
export function offtakeStat(stage: string, pct: number | null | undefined): CardStat & { pct: number | null } {
  const key = stageKey(stage);
  const resolved = resolveProjectField(LADDER_KEY, key, pct, LADDER_STAGES.includes(key) ? [LADDER_KEY] : ["none"]);
  return resolved.kind === "value"
    ? { text: `${resolved.value.toFixed(0)}%`, absent: false, pct: Math.max(0, Math.min(100, resolved.value)) }
    : { text: absenceCopy(resolved, key), absent: true, pct: null };
}

/** Accent bar colour by technology. Identification only, it carries no judgement. */
const TECHNOLOGY_ACCENT: Record<string, string> = {
  "waste heat recovery": "bg-chart-1",
  "thermal storage": "bg-info",
  "biomass chp": "bg-chart-3",
  geothermal: "bg-chart-4",
  "large heat pump": "bg-chart-5",
  "solar thermal": "bg-warning",
  "river water cooling": "bg-chart-2",
  "seawater cooling": "bg-accent",
  hybrid: "bg-muted-foreground",
};
export const technologyAccent = (technology: string) => TECHNOLOGY_ACCENT[technology.trim().toLowerCase()] ?? "bg-primary";

export type OpportunityFilters = { country: string; technology: string; capacityBand: string; minTicketBand: string; stage: string };
export const NO_FILTERS: OpportunityFilters = { country: "all", technology: "all", capacityBand: "all", minTicketBand: "all", stage: "all" };
type Filterable = { country: string; technology: string; stage: string; capacityBand?: string | null; minTicketBand?: string | null };

/** The five Opportunities filters. "all" leaves a dimension open. */
export function filterOpportunities<T extends Filterable>(projects: readonly T[], filters: OpportunityFilters): T[] {
  return projects.filter((project) =>
    (filters.country === "all" || project.country === filters.country) &&
    (filters.technology === "all" || project.technology === filters.technology) &&
    (filters.capacityBand === "all" || project.capacityBand === filters.capacityBand) &&
    (filters.minTicketBand === "all" || project.minTicketBand === filters.minTicketBand) &&
    (filters.stage === "all" || stageKey(project.stage) === filters.stage));
}

export function resultSummary(projects: readonly { country: string }[]) {
  const countries = new Set(projects.map((project) => project.country)).size;
  return `${projects.length} ${projects.length === 1 ? "project" : "projects"} across ${countries} ${countries === 1 ? "country" : "countries"}`;
}
