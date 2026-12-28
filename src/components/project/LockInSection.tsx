import type { ProjectDetail } from "@/lib/blankProject";
import { paymentModelValue } from "@/lib/assetCondition";
import { countryFacts, type CountryFact } from "@/lib/countryProfile";
import { useCountryLibrary, useCountryProfile } from "@/hooks/useCountryProfile";
import { LOCK_IN_INPUTS, LOCK_IN_RULE, LOCK_IN_SCALE, lockInGap, lockInPosition } from "@/lib/lockIn";
import { absenceCopy } from "@/lib/projectAbsence";
import { countryName } from "@/lib/news/regions";
import { cn } from "@/lib/utils";

const NOT_PROVIDED = absenceCopy({ kind: "absence", reason: "not_provided" }, "");
const sourceLine = (fact: CountryFact | undefined) => fact?.source ? <span className="mt-0.5 block text-xs text-muted-foreground"><a href={fact.source.url} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">{fact.source.title}</a>, data year {fact.source.year}, {fact.source.confidence} confidence</span> : null;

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
    { label: LOCK_IN_INPUTS.connectionObligation, from: "Country library", value: connection?.value ?? null, absence: NOT_PROVIDED, source: sourceLine(connection) },
    { label: LOCK_IN_INPUTS.thirdPartyAccess, from: "Country library", value: null, absence: NOT_PROVIDED, source: null },
    { label: LOCK_IN_INPUTS.priceOversight, from: "Country library", value: price?.value ?? null, absence: NOT_PROVIDED, source: sourceLine(price) },
    { label: LOCK_IN_INPUTS.paymentModel, from: `Developer-stated${asOf ? `, as of ${asOf}` : ""}`, value: payment.absent ? null : payment.text, absence: payment.text, source: null },
  ];
  return <section aria-labelledby="lock-in">
    <h2 id="lock-in" className="mb-3 font-display text-2xl font-semibold">Lock-in and switching</h2>
    <p className="mb-5 text-xs text-muted-foreground">Connection obligation, third-party access and price oversight come from the DHC Market country library. The payment model is developer-stated.</p>
    <ol className="grid gap-3 sm:grid-cols-3" aria-label="Lock-in scale, from compulsory connection to free choice">
      {LOCK_IN_SCALE.map((step) => {
        const here = result.position === step.key;
        return <li key={step.key} className={cn("rounded-md border p-4", here ? "border-primary bg-card" : "border-border bg-muted/40")}>
          {here && <p className="mb-2 inline-block rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">This project</p>}
          <p className="text-sm font-semibold text-foreground">{step.label}</p>
          <p className="mt-1 text-xs text-muted-foreground">{step.description}</p>
        </li>;
      })}
    </ol>
    {loading ? <p role="status" className="mt-3 text-sm text-muted-foreground">Loading country context...</p> : gap && <p className="mt-3 text-sm text-muted-foreground">{gap}</p>}
    <dl className="mt-5 divide-y divide-border rounded-md border border-border bg-card px-4 text-sm">
      {rows.map((item) => <div key={item.label} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <dt><span className="text-foreground">{item.label}</span><span className="block text-xs text-muted-foreground">{item.from}</span></dt>
        <dd>{item.value === null ? <span className="text-muted-foreground">{item.absence}</span> : <><span className="font-semibold">{item.value}</span>{item.source}</>}</dd>
      </div>)}
    </dl>
    <p className="mt-3 text-xs text-muted-foreground">{LOCK_IN_RULE}</p>
    <p className="mt-3 text-sm text-muted-foreground">Read together, these four values are what tells an investor whether the sector has monopoly character and how likely a stranded asset is over a long hold.</p>
  </section>;
}

/** How this compares: one row per country in the library. One honest line when the library is empty. */
export function CountryComparison({ country }: { country: string }) {
  const library = useCountryLibrary();
  const own = country.trim().toUpperCase();
  const rows = library ? [...library.values()].map((row) => ({ code: row.country_code, name: countryName(row.country_code), regime: countryFacts(row).find((fact) => fact.key === "regulatory_regime") })).sort((a, b) => a.name.localeCompare(b.name)) : [];
  return <section aria-labelledby="how-this-compares">
    <h2 id="how-this-compares" className="mb-3 font-display text-2xl font-semibold">How this compares</h2>
    <p className="mb-4 text-xs text-muted-foreground">From the DHC Market country library, researched from public sources. Where a country publishes no allowed return, that is what is shown, rather than a blank or a zero.</p>
    {library === null ? <p role="status" className="text-sm text-muted-foreground">Loading country library...</p> : rows.length === 0 ? <p className="text-sm text-muted-foreground">The country library holds no country yet, so there is nothing to compare against.</p> :
      <div className="overflow-x-auto rounded-xl border border-border"><table className="w-full min-w-[520px] text-sm">
        <thead><tr className="bg-muted/50 text-left text-xs uppercase tracking-[0.1em] text-muted-foreground"><th scope="col" className="p-4 font-semibold">Country</th><th scope="col" className="p-4 font-semibold">Regime</th><th scope="col" className="p-4 font-semibold">Allowed return</th></tr></thead>
        <tbody>{rows.map((item) => <tr key={item.code} className={cn("border-t border-border align-top", item.code === own && "bg-muted/40")}>
          <th scope="row" className="p-4 text-left font-medium">{item.name}{item.code === own && <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">This project</span>}</th>
          <td className="p-4">{item.regime?.value ? <><span className="font-semibold">{item.regime.value}</span>{sourceLine(item.regime)}</> : <span className="text-muted-foreground">{NOT_PROVIDED}</span>}</td>
          <td className="p-4 text-muted-foreground">{NOT_PROVIDED}</td>
        </tr>)}</tbody>
      </table></div>}
  </section>;
}
