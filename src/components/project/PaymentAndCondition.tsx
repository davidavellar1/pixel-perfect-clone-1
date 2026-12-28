import type { ProjectDetail } from "@/lib/blankProject";
import { ageAxis, assetConditionValues, REPLACEMENT_BAND } from "@/lib/assetCondition";
import { Absent, Dl, DlRow, RecordCard, Src } from "./record";

const stated = (asOf?: string | null) => `Developer-stated${asOf ? `, as of ${asOf}` : ""}.`;
const PROJECT_TYPE: Record<string, string> = { greenfield: "Greenfield", brownfield: "Brownfield", extension: "Extension", modernisation: "Modernisation" };

/** Asset and pipe condition: the mean age on a scale against a reference replacement range, beside the labelled rows. No score. */
export function AssetConditionCard({ project, asOf }: { project: ProjectDetail; asOf?: string | null }) {
  const { age, rows } = assetConditionValues({
    projectType: project.projectType,
    stage: project.submission?.stage || project.stage,
    askedFields: project.askedFields,
    meanAgeYears: project.networkMeanAgeYears,
    pipeType: project.predominantPipeType,
    conditionSurvey: project.conditionSurvey,
  });
  const axis = age.years == null ? null : ageAxis(age.years);
  return <RecordCard title="Asset and pipe condition">
    <div className="grid gap-[22px] lg:grid-cols-2">
      <div className="min-w-0 pt-0.5">
        <div className="mb-[11px] flex items-baseline justify-between gap-3">
          <span className="text-xs text-muted-foreground">{age.label}</span>
          {age.absent ? <Absent>{age.text}</Absent> : <b className="font-display text-[17px] font-semibold tracking-[-.022em]">{age.text}</b>}
        </div>
        {axis && age.years != null && <figure>
          <div className="relative h-[9px] rounded-[5px] bg-border" role="img" aria-label={`Network mean age ${age.years} years, shown against a reference replacement range of ${REPLACEMENT_BAND.from} to ${REPLACEMENT_BAND.to} years for pre-insulated steel pipe.`}>
            <span className="absolute inset-y-0 bg-[repeating-linear-gradient(45deg,color-mix(in_oklab,var(--warning)_45%,transparent)_0_4px,color-mix(in_oklab,var(--warning)_18%,transparent)_4px_8px)]" style={{ left: `${axis.bandStart}%`, width: `${axis.bandEnd - axis.bandStart}%` }} />
            <span className="absolute -top-1 h-[17px] w-[3px] -translate-x-1/2 rounded-sm bg-foreground" style={{ left: `${axis.marker}%` }} />
          </div>
          <div className="relative mt-1.5 h-4 text-[10px] text-muted-foreground" aria-hidden="true">
            <span className="absolute left-0">0</span>
            <span className="absolute -translate-x-1/2" style={{ left: `${axis.bandStart}%` }}>{REPLACEMENT_BAND.from}</span>
            <span className="absolute -translate-x-1/2" style={{ left: `${axis.bandEnd}%` }}>{REPLACEMENT_BAND.to}</span>
            <span className="absolute right-0">{axis.max} yrs</span>
          </div>
          <figcaption className="mt-[9px] text-[11px] text-muted-foreground">The shaded band is the {REPLACEMENT_BAND.from} to {REPLACEMENT_BAND.to} year reference replacement range for pre-insulated steel pipe. The marker is this network. The range is a reference, not a target or an assessment.</figcaption>
        </figure>}
      </div>
      <Dl className="min-w-0 content-start">
        {rows.map((item) => <DlRow key={item.label} label={item.label}>{item.absent ? <Absent>{item.text}</Absent> : item.text}</DlRow>)}
        {project.projectType && <DlRow label="Project type">{PROJECT_TYPE[project.projectType] ?? project.projectType.replaceAll("_", " ")}</DlRow>}
      </Dl>
    </div>
    <Src><b>{stated(asOf)}</b> Optional, and asked only where a network already exists. On a greenfield project all three read as not applicable to this project.</Src>
  </RecordCard>;
}
