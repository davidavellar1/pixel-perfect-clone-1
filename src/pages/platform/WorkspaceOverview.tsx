import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { AccessRequestRow } from "@/lib/access";
import { gateCounts, overviewTiles, waitingOnYou, type GateCounts } from "@/lib/overview";
import { Absent, BarRow, Bars, Pill, RecordCard, Src, Tile } from "@/components/project/record";
import { useWatchlist } from "@/hooks/useWatchlist";
import { MIN_NEWS_RELEVANCE } from "@/lib/news/policy";
import type { Tables } from "@/integrations/supabase/types";

type Listing = Pick<Tables<"project">, "id" | "title" | "country_code" | "public_ref" | "visibility" | "lifecycle_stage" | "asked_fields">;
type Interest = Pick<Tables<"project_interest">, "project_id" | "stage" | "indicated_commitment">;
type Offer = Pick<Tables<"project_transaction">, "project_id" | "equity_sought">;
type Name = { title: string; ref: string };
type News = Pick<Tables<"news_item">, "id" | "title" | "title_en" | "url" | "published_at" | "publisher">;
type Data = { listings: Listing[]; interests: Interest[]; offers: Offer[]; incoming: AccessRequestRow[]; outgoing: AccessRequestRow[]; teasers: Map<string, Name>; news: News[] };

const GATES: { key: keyof GateCounts; investor: string; developer: string }[] = [
  { key: "qualification", investor: "You expressed interest", developer: "Expressed interest" },
  { key: "acceptance", investor: "Developer accepted you", developer: "You accepted" },
  { key: "dataRoom", investor: "Data room granted", developer: "You opened the data room" },
];
const GATE_FILL = ["bg-foreground", "bg-primary", "bg-accent"];

/** One side of the account: each gate as a bar measured against the first gate's count. */
function GateColumn({ title, link, linkLabel, counts, side }: { title: string; link: string; linkLabel: string; counts: GateCounts; side: "investor" | "developer" }) {
  const base = counts.qualification;
  return <div className="min-w-0">
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-[9px]">
      <h3 className="text-[12.5px] font-semibold text-muted-foreground">{title}</h3>
      <Link to={link} className="text-[11.5px] font-semibold text-primary hover:underline">{linkLabel}</Link>
    </div>
    <Bars>{GATES.map((gate, index) => <BarRow key={gate.key} label={gate[side]} value={counts[gate.key]} share={base > 0 ? counts[gate.key] / base * 100 : null} fill={GATE_FILL[index] ?? "bg-primary"} />)}</Bars>
  </div>;
}

export default function WorkspaceOverview() {
  const { user } = useAuth();
  const { items: watched } = useWatchlist();
  const watchedKey = watched.map((item) => item.project_id).join(",");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!user) return;
    let active = true;
    void (async () => {
      try {
        const [profile, outgoing, interests] = await Promise.all([
          supabase.from("developer_profiles").select("id").eq("user_id", user.id).maybeSingle(),
          supabase.from("access_request").select("*").eq("investor_user_id", user.id),
          supabase.from("project_interest").select("project_id,stage,indicated_commitment").eq("investor_user_id", user.id),
        ]);
        for (const result of [profile, outgoing, interests]) if (result.error) throw result.error;
        const owned = profile.data ? await supabase.from("project").select("id,title,country_code,public_ref,visibility,lifecycle_stage,asked_fields").eq("developer_id", profile.data.id) : { data: [], error: null };
        if (owned.error) throw owned.error;
        const listings = owned.data ?? [];
        const ids = listings.map((listing) => listing.id);
        // Followed projects: the watchlist and every project the member sent a request on, as the news panel always used.
        const followedIds = [...new Set([...watched.map((item) => item.project_id), ...(outgoing.data ?? []).map((request) => request.project_id)])];
        const [incoming, offers, teasers] = await Promise.all([
          ids.length ? supabase.from("access_request").select("*").in("project_id", ids).neq("investor_user_id", user.id) : { data: [], error: null },
          ids.length ? supabase.from("project_transaction").select("project_id,equity_sought").in("project_id", ids) : { data: [], error: null },
          followedIds.length ? supabase.from("project_teaser").select("id,public_ref,teaser_title,country_code").in("id", followedIds) : { data: [], error: null },
        ]);
        for (const result of [incoming, offers, teasers]) if (result.error) throw result.error;
        // News in the member's markets: the countries of their own listings and of the projects they follow.
        const countries = [...new Set([...listings.map((listing) => listing.country_code.trim()), ...(teasers.data ?? []).flatMap((row) => row.country_code ? [row.country_code.trim()] : [])])];
        const news = countries.length ? await supabase.from("news_item").select("id,title,title_en,url,published_at,publisher").eq("hidden", false).gte("relevance", MIN_NEWS_RELEVANCE).overlaps("country_codes", countries).order("published_at", { ascending: false }).limit(3) : { data: [], error: null };
        if (!active) return;
        // Requests the member sent are named by the anonymised teaser title only.
        const names = new Map<string, Name>();
        for (const row of teasers.data ?? []) if (row.id && row.public_ref) names.set(row.id, { title: row.teaser_title ?? "Listing", ref: row.public_ref });
        setData({ listings, interests: interests.data ?? [], offers: offers.data ?? [], incoming: incoming.data ?? [], outgoing: outgoing.data ?? [], teasers: names, news: news.data ?? [] });
        setError(false);
      } catch { if (active) setError(true); }
    })();
    return () => { active = false; };
  }, [user?.id, watchedKey]);

  const tiles = data ? overviewTiles(data) : [];
  const waiting = data ? waitingOnYou({ incoming: data.incoming, outgoing: data.outgoing, own: new Map(data.listings.map((listing) => [listing.id, { title: listing.title, ref: listing.public_ref }])), teasers: data.teasers }) : [];
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  return <div className="workspace-container grid gap-4">
    <header className="mb-1">
      <p className="font-display text-[10.5px] font-semibold uppercase tracking-[.16em] text-primary">{today}</p>
      <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-[-.02em]">Where you stand, and what is waiting on you</h1>
      <p className="mt-1.5 text-[13px] text-muted-foreground">Your position as an investor and as a developer, shown together.</p>
    </header>
    {error && <p role="alert" className="text-sm text-destructive">Your activity could not be loaded. Please refresh before making a decision.</p>}
    {!data ? (!error && <div role="status" aria-label="Loading your overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}</div>) : <>
      <section aria-label="Your position" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{tiles.map((tile) => <Tile key={tile.label} label={tile.label} value={tile.value} caption={tile.caption} absent={tile.absent} />)}</section>

      <RecordCard title="Waiting on you" pill={waiting.length > 0 ? <Pill tone="warn">{waiting.length} open</Pill> : undefined} bodyClassName="py-1">
        {!waiting.length ? <p className="py-3"><Absent>Nothing is waiting on you.</Absent></p> : <ul>{waiting.map((item) => <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border py-3 last:border-0 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          <div className="min-w-0">
            <b className="block truncate text-[13.5px] font-semibold">{item.project}</b>
            <span className="block text-xs text-muted-foreground">{item.ask}</span>
          </div>
          <Pill tone={item.days >= 5 ? "warn" : "plain"} className="col-start-1 row-start-2 justify-self-start sm:col-start-2 sm:row-start-1">{item.waited}</Pill>
          <Button size="sm" asChild className="row-span-2 sm:row-span-1"><Link to={item.to}>{item.action}</Link></Button>
        </li>)}</ul>}
        <Src className="mb-3 mt-1">The pill is the clock, not a score: how long each request has waited. Silence never accepts.</Src>
      </RecordCard>

      <RecordCard title="Both sides of your account" pill={<Pill>Your own counts</Pill>}>
        <div className="grid gap-x-9 gap-y-6 lg:grid-cols-2">
          <GateColumn title="As developer, requests on your listings" link="/app/listing" linkLabel="Open Listing" counts={gateCounts(data.incoming)} side="developer" />
          <GateColumn title="As investor, your access across the market" link="/app/investing" linkLabel="Open Investing" counts={gateCounts(data.outgoing)} side="investor" />
        </div>
        <Src className="mt-3.5"><b>Computed</b> from access requests. Each bar is measured against the requests sent on that side. The data room is a separate approval after acceptance.</Src>
      </RecordCard>

      {data.news.length > 0 && <RecordCard title="Market news" pill={<Button variant="outline" size="sm" asChild><Link to="/app/news">All news</Link></Button>} bodyClassName="py-1">
        <ul>{data.news.map((item) => <li key={item.id} className="border-b border-border last:border-0">
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
            <span className="min-w-0"><b className="block text-[13.5px] font-semibold group-hover:text-primary">{item.title_en || item.title}</b><span className="block text-xs text-muted-foreground">{[item.publisher, new Date(item.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "long" })].filter(Boolean).join(" \u00b7 ")}</span></span>
            <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </a>
        </li>)}</ul>
        <Src className="mb-3 mt-1">Only items that touch a country of your listings or of projects you follow. Nothing here is a recommendation.</Src>
      </RecordCard>}
    </>}
  </div>;
}
