import type { FieldResolution } from '@/lib/projectAbsence';
import { absenceCopy } from '@/lib/projectAbsence';
import type { CarbonFigures } from '@/lib/carbon';
import type { ProjectListing } from '@/hooks/useProjectListings';
import { bundleExactFigures } from '@/lib/figureDisclosure';
export function portfolioFigures(projects: ProjectListing[]) {
 const exact=projects.filter(p=>bundleExactFigures(p)!==null);
 const capacity=exact.filter(p=>Number.isFinite(p.capacityMw)&&p.capacityMw>0);
 const capex=exact.filter(p=>p.capex!==null&&Number.isFinite(p.capex));
 const equity=exact.filter(p=>p.equitySought!==null&&Number.isFinite(p.equitySought));
 const tickets=exact.flatMap(p=>p.minTicket!==null&&Number.isFinite(p.minTicket)?[p.minTicket]:[]);
 return {capacity:capacity.reduce((n,p)=>n+p.capacityMw,0),capacityCount:capacity.length,capex:capex.reduce((n,p)=>n+(p.capex??0),0),capexCount:capex.length,equity:equity.reduce((n,p)=>n+(p.equitySought??0),0),equityCount:equity.length,entryFloor:tickets.length?Math.max(...tickets):null,ticketCount:tickets.length};
}
export function portfolioGroups(projects: ProjectListing[],key:'country'|'technology',metric:'capex'|'capacityMw') {
 const totals=new Map<string,number>();
 projects.filter(p=>bundleExactFigures(p)!==null).forEach(p=>{const v=p[metric];if(v!==null&&Number.isFinite(v)&&v>0)totals.set(p[key],(totals.get(p[key])??0)+v);});
 return [...totals].map(([name,value])=>({name,value}));
}
export function teaserExport(projects: ProjectListing[]) {
 // Always use the safe teaser title and bands, even when the viewer holds access.
 const quote=(v:string)=>`"${v.replaceAll('"','""')}"`;
 return [['Country','Stage','Technology','Capacity band','Capex band','Minimum ticket band'],...projects.map(p=>[p.country,p.stage,p.technology,p.capacityBand??'',p.capexBand??'',p.minTicketBand??''])].map(row=>row.map(quote).join(',')).join('\r\n');
}


export type ProjectCarbon = { carbon: FieldResolution<CarbonFigures>; missing: string[] };
export type Financed =
  | { kind: 'value'; tonnes: number; sharePct: number; inputs: { commitment: number; capex: number; projectTonnes: number } }
  | { kind: 'absence'; missing: string[] };

/**
 * Financed emissions of one holding: the project's annual emissions times the member's stake.
 * Stake = indicated commitment / developer-stated total capex. Any missing input, including a
 * country factor the library does not hold, gives an absence that names it. No default factor exists.
 */
export function financedEmissions(input: { commitment: number | null; capex: number | null; carbon: ProjectCarbon | undefined }): Financed {
  const missing: string[] = [];
  const commitment = input.commitment !== null && Number.isFinite(input.commitment) && input.commitment > 0 ? input.commitment : null;
  const capex = input.capex !== null && Number.isFinite(input.capex) && input.capex > 0 ? input.capex : null;
  if (commitment === null) missing.push('your indicated commitment');
  if (capex === null) missing.push('developer-stated total capex');
  if (!input.carbon) missing.push('developer-stated annual heat output and design energy mix');
  else missing.push(...input.carbon.missing);
  if (commitment === null || capex === null || !input.carbon || input.carbon.carbon.kind !== 'value' || missing.length) return { kind: 'absence', missing: missing.length ? missing : ['inputs for the annual emissions calculation'] };
  const projectTonnes = input.carbon.carbon.value.projectTonnes;
  return { kind: 'value', tonnes: projectTonnes * commitment / capex, sharePct: commitment / capex * 100, inputs: { commitment, capex, projectTonnes } };
}

/** The typed absence for a financed-emissions figure, naming what is missing. */
export const financedAbsenceCopy = (missing: string[]) => `${absenceCopy({ kind: 'absence', reason: 'not_provided' }, '')}: ${missing.join('; ')}`;

/** What a bundle selection adds up to. Every total reports how many of the selected projects it covers. */
export function bundleTotals(projects: ProjectListing[], carbon: ReadonlyMap<string, ProjectCarbon>) {
  const figures = portfolioFigures(projects);
  const exact = projects.filter(p => bundleExactFigures(p) !== null);
  const reductions = exact.flatMap(p => { const c = carbon.get(p.id)?.carbon; return c?.kind === 'value' ? [c.value.reductionTonnes] : []; });
  const contracted = exact.flatMap(p => p.contractedPct !== null && p.contractedPct !== undefined && Number.isFinite(p.contractedPct) ? [p.contractedPct] : []);
  return {
    total: projects.length,
    equity: figures.equity, equityCount: figures.equityCount,
    capex: figures.capex, capexCount: figures.capexCount,
    capacity: figures.capacity, capacityCount: figures.capacityCount,
    technologies: [...new Set(projects.map(p => p.technology).filter(Boolean))].sort(),
    co2ReductionTonnes: reductions.reduce((n, v) => n + v, 0), co2Count: reductions.length,
    co2Missing: [...new Set(exact.flatMap(p => carbon.get(p.id)?.missing ?? []))],
    contractedMin: contracted.length ? Math.min(...contracted) : null, contractedMax: contracted.length ? Math.max(...contracted) : null, contractedCount: contracted.length,
  };
}

/** Projects a member tracks without owning: watchlisted or with a live request, never a holding. */
export function prospects(projects: ProjectListing[], holdingIds: ReadonlySet<string>) {
  return projects.filter(p => !holdingIds.has(p.id) && (p.watchlisted || ['pending', 'granted', 'granted_full'].includes(p.accessState)));
}

/**
 * Capacity attributable to the member: stake (indicated commitment over developer-stated capex)
 * times developer-stated capacity, summed over the positions that carry all three inputs.
 */
export function attributableCapacity(rows: readonly { commitment: number | null; capex: number | null; capacityMw: number | null }[]) {
  const parts = rows.flatMap(row => row.commitment !== null && row.commitment > 0 && row.capex !== null && row.capex > 0 && row.capacityMw !== null && row.capacityMw > 0 ? [row.capacityMw * row.commitment / row.capex] : []);
  return { mw: parts.reduce((n, v) => n + v, 0), count: parts.length, total: rows.length };
}

/** Earliest and latest stated target-close quarter in a selection, ordered by year then quarter. */
export function closeWindow(quarters: readonly (string | null | undefined)[]) {
  const stated = quarters.flatMap(value => {
    const year = value?.match(/(\d{4})/)?.[1]; const quarter = value?.match(/Q([1-4])/i)?.[1];
    return value && year && quarter ? [{ label: value.trim(), order: Number(year) * 4 + Number(quarter) }] : [];
  }).sort((a, b) => a.order - b.order);
  const first = stated[0]; const last = stated[stated.length - 1];
  return first && last ? { from: first.label, to: last.label, count: stated.length } : null;
}
