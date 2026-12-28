import type { ProjectDetail } from "@/lib/blankProject";
import { ProjectFieldValue } from "./ProjectFieldValue";

const STATUS_LABEL: Record<string, string> = { completed: "Completed", in_progress: "In progress", planned: "Planned" };
const dotClass = (status: string) => status === "completed" ? "bg-primary" : status === "in_progress" ? "border-2 border-primary bg-background" : "border-2 border-muted-foreground/30 bg-background";

/**
 * Development timeline. From md up it is one grid column per milestone: the rail is drawn by the
 * two flexible segments either side of each dot, so it always crosses the dot's vertical centre,
 * and each card sits in its own column under its own dot. Below md it is the vertical list.
 */
export default function ProjectTimeline({ project, granted }: { project: ProjectDetail; granted: boolean }) {
  const steps = project.timeline;
  return <section aria-labelledby="project-timeline">
    <h2 id="project-timeline" className="mb-3 font-serif text-2xl font-bold text-foreground">Development timeline</h2>
    <div className="mb-6 border-t border-border" />
    {steps.length === 0 ? <p className="rounded-xl border border-dashed border-border bg-muted/40 px-5 py-6 text-sm text-muted-foreground">
      {granted ? <ProjectFieldValue fieldKey="milestone.label" stage={project.stage} askedFields={project.askedFields} /> : "Opens when the developer accepts your request."}
    </p> : <div className="relative ml-4 md:ml-0 md:overflow-x-auto md:pb-2">
      <div aria-hidden="true" className="absolute bottom-3 left-3 top-3 w-px bg-border md:hidden" />
      <ol data-testid="timeline" className="md:grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(9.5rem, 1fr))` }}>
        {steps.map((step, index) => <li key={`${step.title}-${index}`} className="relative pb-10 pl-10 last:pb-0 md:flex md:flex-col md:p-0">
          <div className="md:flex md:items-center">
            <span aria-hidden="true" className={`hidden h-px flex-1 md:block ${index === 0 ? "bg-transparent" : "bg-border"}`} />
            <span data-testid="timeline-dot" className={`absolute left-0.5 top-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full md:static ${dotClass(step.status)}`}>
              {step.status === "in_progress" && <span className="h-2 w-2 rounded-full bg-primary" />}
            </span>
            <span aria-hidden="true" className={`hidden h-px flex-1 md:block ${index === steps.length - 1 ? "bg-transparent" : "bg-border"}`} />
          </div>
          <div className="md:flex-1 md:px-1.5 md:pt-3">
            <div data-testid="timeline-card" className="md:h-full md:rounded-lg md:border md:border-border md:bg-card md:p-3 md:text-center">
              <h3 className="text-base font-bold text-foreground md:text-sm">{step.title}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">{[STATUS_LABEL[step.status], step.date].filter(Boolean).join(" · ")}</p>
              {step.description && <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground md:text-xs">{step.description}</p>}
            </div>
          </div>
        </li>)}
      </ol>
    </div>}
  </section>;
}
