import type { ProjectDetail } from "@/lib/blankProject";
import { asOfLine, eur } from "@/data/investorGrade";

/** Developer-stated capital stack against total capex. `compact` leaves out the per-line cards, which stay on Financial. */
export default function CapitalStack({ project, numericCapex, asOf, compact = false }: { project: ProjectDetail; numericCapex: number | null; asOf?: string | null; compact?: boolean }) {
  const stack = project.capitalStack ?? [];
  if (!stack.length) return null;
  return <section>
    <h2 className="mb-3 font-serif text-2xl font-bold text-foreground">{compact ? "Capital stack against capex" : "Capital stack"}</h2>
    <p className="mb-3 text-xs text-muted-foreground">Developer-stated.{asOf ? ` ${asOfLine("Financial information", asOf)}.` : ""}</p>
    <div className="mb-6 border-t border-border" />
    <div className="rounded-xl border border-border bg-muted/50 p-6">
      <p className="mb-4 text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
        TOTAL PROJECT FINANCING{numericCapex != null ? ` - ${eur(numericCapex)}` : ""}
      </p>
      <div className={`flex h-10 overflow-hidden rounded-lg ${compact ? "mb-4" : "mb-6"}`}>
        {stack.map((item) => <div key={item.label} className="flex items-center justify-center text-xs font-medium text-inverse-foreground" style={{ width: `${item.percentage}%`, backgroundColor: item.color }}>
          {item.label} {item.percentage}%
        </div>)}
      </div>
      {compact ? <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
        {stack.map((item) => <li key={item.label} className="flex items-center gap-2">
          <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
          <span className="text-muted-foreground">{item.label}</span><span className="font-semibold text-foreground">{item.amount}</span>
        </li>)}
      </ul> : <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {stack.map((item) => <div key={item.label} className="rounded-lg border border-border bg-card p-4">
          <div className="mb-1 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="text-sm font-bold text-foreground">{item.label}</span>
            </div>
            <span className="text-sm font-bold text-foreground">{item.amount}</span>
          </div>
          <p className="text-xs text-muted-foreground">{item.description}</p>
        </div>)}
      </div>}
    </div>
  </section>;
}
