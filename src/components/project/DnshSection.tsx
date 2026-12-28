import { Check, Minus } from "lucide-react";
import type { ProjectDetail } from "@/lib/blankProject";
import { dnshView } from "@/lib/dnsh";
import { cn } from "@/lib/utils";
import { Absent, Pill, RecordCard, Src } from "./record";

/** Do no significant harm: the six EU Taxonomy objectives, assessed or not, with the developer's own text. */
export default function DnshSection({ project }: { project: ProjectDetail }) {
  const view = dnshView(project.submission, project.submission?.stage || project.stage);
  if (view.kind === "absent") return <RecordCard title="Do no significant harm"><Absent>{view.text}</Absent></RecordCard>;
  return <RecordCard title="Do no significant harm" pill={<Pill tone={view.status === "Not assessed" ? "plain" : "ok"}>{view.status}</Pill>}>
    <ul className="grid gap-2">
      {view.rows.map((row) => <li key={row.objective} className="flex gap-[11px] rounded-[9px] border border-border bg-background px-3 py-2.5">
        <span className={cn("mt-px grid h-[17px] w-[17px] flex-none place-items-center rounded-full text-inverse-foreground", row.assessed ? "bg-success" : "bg-muted-foreground")}>
          {row.assessed ? <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" /> : <Minus className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />}
          <span className="sr-only">{row.assessed ? "Assessed" : "Not assessed"}</span>
        </span>
        <div className="min-w-0">
          <b className="block text-[12.5px] font-semibold">{row.objective}</b>
          <span className="block break-words text-xs text-muted-foreground">
            {row.assessed ? <>{row.position && <>Developer-stated position: {row.position}. </>}{row.text ?? (row.position ? "" : "Not provided")}</> : "Not assessed"}
          </span>
        </div>
      </li>)}
    </ul>
    <Src><b>Developer-stated.</b> {view.attribution}{view.date ? ` Assessment dated ${view.date}.` : ""} DHC Market does not verify this assessment.</Src>
  </RecordCard>;
}
