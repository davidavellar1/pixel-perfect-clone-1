import type { ProjectDetail } from "@/lib/blankProject";
import { stageName } from "@/lib/projectAbsence";
import { STAGES, STAGE_LABELS } from "@/lib/submission/stageSchema";
import { cn } from "@/lib/utils";
import { ProjectFieldValue } from "./ProjectFieldValue";
import { Absent, Pill, RecordCard, Src } from "./record";

const STATUS = {
  completed: { label: "Completed", tone: "ok" },
  in_progress: { label: "In progress", tone: "accent" },
  planned: { label: "Planned", tone: "plain" },
} as const;

/**
 * Project timeline: the five lifecycle stages as a row of nodes with the current one marked,
 * then the developer's milestones as equal columns beneath a rule.
 */
export default function ProjectTimeline({ project, granted }: { project: ProjectDetail; granted: boolean }) {
  const steps = project.timeline;
  const current = (STAGES as readonly string[]).indexOf(stageName(project.stage.trim().toLowerCase().replaceAll(" ", "_")));
  const currentStage = STAGES[current];
  return <RecordCard title="Project timeline" pill={currentStage ? <Pill tone="accent">{STAGE_LABELS[currentStage]}</Pill> : undefined}>
    <ol className="flex pb-1 pt-1.5" aria-label="Lifecycle stage">
      {STAGES.map((stage, index) => {
        const done = current >= 0 && index < current; const now = index === current;
        return <li key={stage} className="min-w-0 flex-1 text-center" {...(now ? { "aria-current": "step" as const } : {})}>
          <span aria-hidden="true" className="mb-[11px] mt-1.5 flex items-center">
            <span className={cn("h-[3px] flex-1", index === 0 ? "bg-transparent" : current >= 0 && index <= current ? "bg-primary" : "bg-border")} />
            <span className={cn("block h-[13px] w-[13px] flex-none rounded-full border-[3px]", done ? "border-primary bg-primary" : now ? "border-primary bg-card ring-[5px] ring-primary/15" : "border-border bg-card")} />
            <span className={cn("h-[3px] flex-1", index === STAGES.length - 1 ? "bg-transparent" : current >= 0 && index < current ? "bg-primary" : "bg-border")} />
          </span>
          <span className={cn("block text-[10px] sm:text-[12.5px]", now ? "font-semibold text-primary" : done ? "font-semibold text-foreground" : "font-medium text-muted-foreground")}>{STAGE_LABELS[stage]}</span>
          {(done || now) && <span className="sr-only">{now ? "Current stage" : "Passed"}</span>}
        </li>;
      })}
    </ol>
    <div className="mt-5 border-t border-border pt-4">
      {steps.length === 0 ? <Absent>{granted ? <ProjectFieldValue fieldKey="milestone.label" stage={project.stage} askedFields={project.askedFields} /> : "Opens when the developer accepts your request."}</Absent> :
        <ol className="-mx-[5px] grid grid-cols-1 gap-y-2.5 sm:grid-cols-[repeat(auto-fit,minmax(148px,1fr))]">
          {steps.map((step, index) => <li key={`${step.title}-${index}`} className="mx-[5px] min-w-0 rounded-[10px] border border-border bg-background px-3 py-[11px]">
            {step.date && <span className="block text-[10px] uppercase tracking-[.07em] text-muted-foreground">{step.date}</span>}
            <b className="mb-[7px] mt-1 block break-words text-[12.5px] font-semibold leading-[1.3]">{step.title}</b>
            <Pill tone={STATUS[step.status].tone}>{STATUS[step.status].label}</Pill>
            {step.description && <span className="mt-[7px] block text-[11px] leading-[1.45] text-muted-foreground">{step.description}</span>}
          </li>)}
        </ol>}
    </div>
    <Src><b>Developer-stated.</b> Completed milestones are recorded by the developer. In progress and planned milestones are the developer's plan.</Src>
  </RecordCard>;
}
