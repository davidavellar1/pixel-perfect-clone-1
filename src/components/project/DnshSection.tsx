import type { ProjectDetail } from "@/lib/blankProject";
import { dnshView } from "@/lib/dnsh";

/** Do no significant harm: the six EU Taxonomy objectives, assessed or not, with the developer's own text. */
export default function DnshSection({ project }: { project: ProjectDetail }) {
  const view = dnshView(project.submission, project.submission?.stage || project.stage);
  return <section aria-labelledby="dnsh">
    <h2 id="dnsh" className="mb-3 font-display text-2xl font-semibold">Do no significant harm</h2>
    <p className="mb-4 text-xs text-muted-foreground">The six EU Taxonomy environmental objectives, in the developer's own words.</p>
    {view.kind === "absent" ? <p className="text-sm text-muted-foreground">{view.text}</p> : <>
      <div className="overflow-x-auto rounded-xl border border-border"><table className="w-full min-w-[560px] text-sm">
        <thead><tr className="bg-muted/50 text-left text-xs uppercase tracking-[0.1em] text-muted-foreground"><th scope="col" className="p-4 font-semibold">Objective</th><th scope="col" className="p-4 font-semibold">Assessment</th><th scope="col" className="p-4 font-semibold">Developer's statement</th></tr></thead>
        <tbody>{view.rows.map((row) => <tr key={row.objective} className="border-t border-border align-top">
          <th scope="row" className="p-4 text-left font-medium">{row.objective}</th>
          <td className="p-4">{row.assessed ? "Assessed" : "Not assessed"}</td>
          <td className="p-4">{row.assessed ? <>
            {row.position && <span className="block text-xs text-muted-foreground">Developer-stated position: {row.position}</span>}
            {row.text ? <span className="break-words">{row.text}</span> : <span className="text-muted-foreground">Not provided</span>}
          </> : null}</td>
        </tr>)}</tbody>
      </table></div>
      <p className="mt-3 text-xs text-muted-foreground">{view.attribution}{view.date ? ` Assessment dated ${view.date}.` : ""} DHC Market does not verify this assessment.</p>
    </>}
  </section>;
}
