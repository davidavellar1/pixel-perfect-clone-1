import { useMemo } from "react";
import { ExternalLink } from "lucide-react";
import type { FundingEntry, Institution } from "@/lib/funding";
import { bareDomain, groupInstitutions, institutionCountry, institutionRows, institutionSummary, sourcedShare } from "@/lib/fundingInstitutions";

/** The four library counts above the tabs. Every figure is derived from the programmes shown. */
export const FundingSummaryTiles = ({ entries }: { entries: FundingEntry[] }) => {
  const summary = useMemo(() => institutionSummary(entries, institutionRows(entries).rows), [entries]);
  const share = sourcedShare(summary.sourcedAndLinked, summary.programmes);
  const tiles: [string, string][] = [
    ["Institutions in the library", String(summary.institutions)],
    ["Member states covered", String(summary.memberStates)],
    ["Programmes recorded", String(summary.programmes)],
    [`Programme records with a source and an official link (${summary.sourcedAndLinked} of ${summary.programmes})`, share === null ? "" : `${share}%`],
  ];
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4" data-testid="funding-summary">
      {tiles.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse justify-end rounded-lg border border-border bg-card p-4">
          <dt className="mt-1 text-xs text-muted-foreground">{label}</dt>
          <dd className="font-display text-2xl font-semibold text-foreground">{value}</dd>
        </div>
      ))}
    </dl>
  );
};

const HEAD = "px-4 pb-[13px] pt-4 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground";
const CELL = "px-4 py-[13px] align-top";

/** Institutions that award the live programmes of the catalogue: one card per kind, identical column widths on every table. */
const FundingInstitutions = ({ entries, onSelect }: { entries: FundingEntry[]; onSelect: (institution: Institution) => void }) => {
  const groups = useMemo(() => groupInstitutions(institutionRows(entries).rows), [entries]);
  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <section key={group.key} aria-labelledby={`institutions-${group.key}`} className="rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5">
            <h3 id={`institutions-${group.key}`} className="font-display text-base font-semibold text-foreground">{group.label}</h3>
            <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              {group.rows.length} {group.rows.length === 1 ? "institution" : "institutions"}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] table-fixed text-sm">
              <colgroup>
                <col className="w-[18%]" /><col className="w-[22%]" /><col className="w-[35%]" /><col className="w-[10%]" /><col className="w-[15%]" />
              </colgroup>
              <thead>
                <tr className="border-b border-border text-left">
                  <th scope="col" className={HEAD}>Country</th>
                  <th scope="col" className={HEAD}>Institution</th>
                  <th scope="col" className={HEAD}>What it does</th>
                  <th scope="col" className={`${HEAD} text-right`}>Programmes</th>
                  <th scope="col" className={`${HEAD} text-right`}>Official page</th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map((row) => {
                  const { institution, programmes } = row;
                  const country = institutionCountry(row);
                  const domain = bareDomain(institution.website);
                  return (
                    <tr key={institution.id} className="border-b border-border last:border-b-0">
                      <td className={CELL}>
                        <span className="flex items-start gap-2">
                          {country.code && <span className="shrink-0 rounded-md bg-foreground px-1.5 py-0.5 text-[11px] font-semibold leading-4 text-background">{country.code}</span>}
                          {country.name && <span className="min-w-0 text-foreground">{country.name}</span>}
                        </span>
                      </td>
                      <th scope="row" className={`${CELL} break-words text-left font-semibold text-foreground`}>{institution.name}</th>
                      <td className={`${CELL} break-words leading-6 text-muted-foreground`}>{institution.description}</td>
                      <td className={`${CELL} text-right`}>
                        <button
                          type="button"
                          onClick={() => onSelect(institution)}
                          aria-label={`Show ${programmes} ${programmes === 1 ? "programme" : "programmes"} of ${institution.name}`}
                          className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary outline-hidden hover:bg-primary/20 focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {programmes}
                        </button>
                      </td>
                      <td className={`${CELL} text-right`}>
                        {institution.website && domain && (
                          <a href={institution.website} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 break-all font-medium text-primary underline">
                            {domain}
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="sr-only">(opens in a new tab)</span>
                          </a>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <p className="text-xs leading-5 text-muted-foreground">
        An institution appears only where the catalogue holds a programme awarded by it. A missing
        official page means we have not recorded one, not that none exists.
      </p>
    </div>
  );
};

export default FundingInstitutions;
