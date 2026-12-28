import type { ProjectDetail } from "@/lib/blankProject";
import { paymentModelValue } from "@/lib/assetCondition";
import { countryFacts, type CountryFact } from "@/lib/countryProfile";
import { useCountryLibrary, useCountryProfile } from "@/hooks/useCountryProfile";
import { LOCK_IN_INPUTS, LOCK_IN_RULE, LOCK_IN_SCALE, lockInGap, lockInPosition } from "@/lib/lockIn";
import { absenceCopy } from "@/lib/projectAbsence";
import { countryName } from "@/lib/news/regions";
import { cn } from "@/lib/utils";
import { Absent, Dl, DlRow, Pill, RecordCard, Src } from "./record";

const NOT_PROVIDED = absenceCopy({ kind: "absence", reason: "not_provided" }, "");
const sourceLine = (fact: CountryFact | undefined) => fact?.source ? <><a href={fact.source.url} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">{fact.source.title}</a>, data year {fact.source.year}, {fact.source.confidence} confidence</> : undefined;

/** Lock-in and switching: four values already held, read together, placed by the rule in lib/lockIn. */
export function LockInSection({ project, asOf }: { project: ProjectDetail; asOf?: string | null }) {
  const { row, loading } = useCountryProfile(project.country);
  const facts = countryFacts(row);
  const connection = facts.find((fact) => fact.key === "connection_obligation");
  const price = facts.find((fact) => fact.key === "heat_price_regulation");
  const payment = paymentModelValue({ stage: project.submission?.stage || project.stage, askedFields: project.askedFields, value: project.paymentModel });
  // The country library has no third-party access field, so this input is always absent for now.
  const result = lockInPosition({ connectionObligation: connection?.value, thirdPartyAccess: null, priceOversight: price?.value, paymentModel: project.paymentModel });
  const gap = lockInGap(result);
  const rows = [
    { label: LOCK_IN_INPUTS.connectionObligation, value: connection?.value ?? null, absence: NOT_PROVIDED, sub: sourceLine(connection) },
    { label: LOCK_IN_INPUTS.thirdPartyAccess, value: null, absence: NOT_PROVIDED, sub: undefined },
    { label: LOCK_IN_INPUTS.priceOversight, value: price?.value ?? null, absence: NOT_PROVIDED, sub: sourceLine(price) },
    { label: LOCK_IN_INPUTS.paymentModel, value: payment.absent ? null : payment.text, absence: payment.text, sub: payment.absent ? undefined : <>{payment.explanation} Developer-stated{asOf ? `, as of ${asOf}` : ""}.</> },
  ];
  return <RecordCard title="Lock-in and switching" pill={<Pill tone="accent">Platform library</Pill>}>
    <ol className="grid gap-0.5" aria-label="Lock-in scale, from compulsory connection to free choice">
      {LOCK_IN_SCALE.map((step) => {
        const here = result.position === step.key;
        return <li key={step.key} className={cn("flex items-center gap-3 rounded-[9px] border px-3 py-[11px]", here ? "border-primary/20 bg-primary/10" : "border-transparent bg-background")}>
          <span aria-hidden="true" className={cn("h-[9px] w-[9px] flex-none rounded-full", here ? "bg-primary" : "bg-border")} />
          <div className="min-w-0 flex-1">
            <b className="block text-[12.5px] font-semibold">{step.label}</b>
            <span className="mt-0.5 block text-[11.5px] text-muted-foreground">{step.description}</span>
          </div>
          {here && <Pill tone="ok">This project</Pill>}
        </li>;
      })}
    </ol>
    {loading ? <p role="status" className="mt-2.5 text-[12.5px] text-muted-foreground">Loading country context...</p> : gap && <p className="mt-2.5 text-[12.5px] text-muted-foreground">{gap}</p>}
    <Dl className="mt-4">
      {rows.map((item) => <DlRow key={item.label} label={item.label} sub={item.sub}>{item.value === null ? <Absent>{item.absence}</Absent> : item.value}</DlRow>)}
    </Dl>
    <Src><b>Four values already held, read together.</b> Connection obligation, third-party access and price oversight come from the DHC Market country library, sourced and dated; the payment model is the developer's. {LOCK_IN_RULE}</Src>
  </RecordCard>;
}

/** How this compares: one row per country in the library. One honest line when the library is empty. */
export function CountryComparison({ country }: { country: string }) {
  const library = useCountryLibrary();
  const own = country.trim().toUpperCase();
  const rows = library ? [...library.values()].map((row) => ({ code: row.country_code, name: countryName(row.country_code), regime: countryFacts(row).find((fact) => fact.key === "regulatory_regime") })).sort((a, b) => a.name.localeCompare(b.name)) : [];
  const head = "pb-2 text-left align-bottom text-[10.5px] font-semibold uppercase tracking-[.07em] text-muted-foreground";
  return <RecordCard title="How this compares">
    {library === null ? <p role="status" className="text-[12.5px] text-muted-foreground">Loading country library...</p> : rows.length === 0 ? <Absent>The country library holds no country yet, so there is nothing to compare against.</Absent> :
      <div className="overflow-x-auto"><table className="w-full min-w-[420px] table-fixed border-collapse text-[13px]">
        <colgroup><col className="w-[30%]" /><col /><col className="w-[28%]" /></colgroup>
        <thead><tr className="border-b border-border"><th scope="col" className={cn(head, "pr-3")}>Country</th><th scope="col" className={cn(head, "pr-3")}>Regime</th><th scope="col" className={cn(head, "text-right")}>Allowed return</th></tr></thead>
        <tbody>{rows.map((item) => <tr key={item.code} className="border-b border-border align-top last:border-0">
          <th scope="row" className={cn("py-[9px] pr-3 text-left", item.code === own ? "font-semibold" : "font-normal")}>{item.name}</th>
          <td className="break-words py-[9px] pr-3 text-muted-foreground">{item.regime?.value ?? <Absent>{NOT_PROVIDED}</Absent>}</td>
          <td className="py-[9px] text-right tabular-nums"><Absent>{NOT_PROVIDED}</Absent></td>
        </tr>)}</tbody>
      </table></div>}
    <Src><b>Source</b> DHC Market country library, researched from public sources. The library holds no allowed-return value yet, so that column shows the absence, never a blank or a zero.</Src>
  </RecordCard>;
}
