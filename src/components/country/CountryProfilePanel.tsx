import { Link } from "@/lib/router-compat";
import { countryFacts } from "@/lib/countryProfile";
import { useCountryProfile } from "@/hooks/useCountryProfile";
import { countryName } from "@/lib/news/regions";
import { Absent, Dl, DlRow, Pill, RecordCard, Src } from "@/components/project/record";

/** Country library panel: each value with its source and vintage, or the typed absence copy. */
export default function CountryProfilePanel({ code, linkToCountry = false, compact = false, record = false }: { code: string; linkToCountry?: boolean; compact?: boolean; record?: boolean }) {
  const { row, loading, failed } = useCountryProfile(code);
  const all = countryFacts(row);
  /** Compact shows the four regulatory facts; the full panel and the country page carry the rest. */
  const facts = compact ? all.slice(0, 4) : all;
  const cc = code.trim().toUpperCase();
  /** On the project record the panel takes the record card layout: label left, value and its source right. */
  if (record) return <RecordCard title={compact ? countryName(cc) : `${countryName(cc)}: market structure`} pill={<Pill tone="accent">Platform library</Pill>} bodyClassName="pt-3">
    {loading ? <p role="status" className="text-[12.5px] text-muted-foreground">Loading country context...</p> : failed ? <p role="alert" className="text-[12.5px] text-destructive">Country context could not be loaded.</p> :
      <Dl>{facts.map((fact) => <DlRow key={fact.key} label={fact.label} sub={fact.source ? <><a href={fact.source.url} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">{fact.source.title}</a>, data year {fact.source.year}, {fact.source.confidence} confidence</> : undefined}>
        {fact.value === null ? <Absent>{fact.absence}</Absent> : fact.value}
      </DlRow>)}</Dl>}
    <Src><b>Source</b> DHC Market country library, researched from public sources, not by the developer. Values are the member state's, not this project's.{compact && !loading && !failed ? ` ${all.length - facts.length} further values are on the Structure tab.` : ""}{linkToCountry && <> <Link to={`/app/countries/${cc}`} className="font-semibold text-primary underline">Country page</Link></>}</Src>
  </RecordCard>;
  return <section aria-labelledby={`country-${cc}`} className="rounded-lg border border-border bg-card p-5">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 id={`country-${cc}`} className="font-display text-lg font-semibold">{countryName(cc)}: country context</h2>
      {linkToCountry && <Link to={`/app/countries/${cc}`} className="text-sm font-semibold text-primary hover:underline">Country page</Link>}
    </div>
    <p className="mt-1 text-xs text-muted-foreground">Researched by DHC Market from public sources, not by the developer. Each value shows its source and data year.</p>
    {loading ? <p role="status" className="mt-4 text-sm text-muted-foreground">Loading country context...</p> : failed ? <p role="alert" className="mt-4 text-sm text-destructive">Country context could not be loaded.</p> :
      <dl className="mt-4 divide-y divide-border text-sm">{facts.map((fact) => <div key={fact.key} className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <dt className="text-muted-foreground">{fact.label}</dt>
        <dd>{fact.value === null ? <span className="text-muted-foreground">{fact.absence}</span> : <>
          <span className="font-semibold">{fact.value}</span>
          {fact.source && <span className="mt-0.5 block text-xs text-muted-foreground"><a href={fact.source.url} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">{fact.source.title}</a>, data year {fact.source.year}, {fact.source.confidence} confidence</span>}
        </>}</dd>
      </div>)}</dl>}
    {compact && !loading && !failed && <p className="mt-3 text-xs text-muted-foreground">{all.length - facts.length} further values are on the Structure tab and the country page.</p>}
  </section>;
}
