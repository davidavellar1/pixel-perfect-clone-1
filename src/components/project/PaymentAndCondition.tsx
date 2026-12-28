import type { ProjectDetail } from "@/lib/blankProject";
import { ageAxis, assetConditionValues, paymentModelValue, REPLACEMENT_BAND } from "@/lib/assetCondition";

const stated = (asOf?: string | null) => `Developer-stated${asOf ? `, as of ${asOf}` : ""}.`;

/** Payment model: a labelled row in the Structure group with what the choice means for risk allocation. */
export function PaymentModelRow({ project, asOf }: { project: ProjectDetail; asOf?: string | null }) {
  const item = paymentModelValue({ stage: project.submission?.stage || project.stage, askedFields: project.askedFields, value: project.paymentModel });
  return (
    <section className="rounded-md border border-border bg-card p-4">
      <dl className="grid gap-2 sm:grid-cols-[12rem_minmax(0,1fr)]">
        <dt className="text-xs text-muted-foreground">{item.label}</dt>
        <dd className="min-w-0">
          <p className={item.absent ? "text-sm text-muted-foreground" : "text-sm font-semibold text-foreground"}>{item.text}</p>
          {item.explanation && <p className="mt-1 text-sm text-muted-foreground">{item.explanation}</p>}
        </dd>
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">{stated(asOf)}</p>
    </section>
  );
}

/** Asset and pipe condition: the mean age against a reference replacement range, and two labelled rows. No score. */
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
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="mb-1 font-display text-2xl font-semibold">Asset and pipe condition</h2>
      <p className="mb-5 text-xs text-muted-foreground">{stated(asOf)}</p>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{age.label}</p>
          <p className={age.absent ? "mt-1 text-sm text-muted-foreground" : "mt-1 text-lg font-semibold text-foreground"}>{age.text}</p>
          {axis && age.years != null && (
            <figure className="mt-4">
              <div
                className="relative h-8 rounded-md border border-border bg-background"
                role="img"
                aria-label={`Network mean age ${age.years} years, shown against a reference replacement range of ${REPLACEMENT_BAND.from} to ${REPLACEMENT_BAND.to} years for pre-insulated steel pipe.`}
              >
                <div className="absolute inset-y-0 border-x border-border bg-muted" style={{ left: `${axis.bandStart}%`, width: `${axis.bandEnd - axis.bandStart}%` }} />
                <div className="absolute inset-y-[-4px] w-0.5 -translate-x-1/2 bg-foreground" style={{ left: `${axis.marker}%` }} />
              </div>
              <div className="relative mt-1 h-4 text-xs text-muted-foreground" aria-hidden="true">
                <span className="absolute left-0">0</span>
                <span className="absolute -translate-x-1/2" style={{ left: `${axis.bandStart}%` }}>{REPLACEMENT_BAND.from}</span>
                <span className="absolute -translate-x-1/2" style={{ left: `${axis.bandEnd}%` }}>{REPLACEMENT_BAND.to}</span>
                <span className="absolute right-0">{axis.max} years</span>
              </div>
              <figcaption className="mt-2 text-xs text-muted-foreground">
                The shaded range is a {REPLACEMENT_BAND.from} to {REPLACEMENT_BAND.to} year reference replacement range for pre-insulated steel pipe. The line marks this network's mean age. The range is a reference, not a target or an assessment.
              </figcaption>
            </figure>
          )}
        </div>
        <dl className="min-w-0 divide-y divide-border">
          {rows.map((item) => (
            <div key={item.label} className="py-3 first:pt-0">
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className={item.absent ? "mt-1 text-sm text-muted-foreground" : "mt-1 break-words text-sm font-medium text-foreground"}>{item.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
