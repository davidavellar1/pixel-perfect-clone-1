import { useEffect, useState } from "react";
import { ArrowRight, Banknote, Briefcase, Building2, Clock, HandCoins, type LucideIcon } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { AccessRequestRow } from "@/lib/access";
import { gateCounts, overviewTiles, waitingOnYou, type GateCounts } from "@/lib/overview";
import { cn } from "@/lib/utils";
import { useWatchlist } from "@/hooks/useWatchlist";
import { MIN_NEWS_RELEVANCE } from "@/lib/news/policy";
import type { Tables } from "@/integrations/supabase/types";

type Listing = Pick<Tables<"project">, "id" | "title" | "country_code" | "public_ref" | "visibility" | "lifecycle_stage" | "asked_fields">;
type Interest = Pick<Tables<"project_interest">, "project_id" | "stage" | "indicated_commitment">;
type Offer = Pick<Tables<"project_transaction">, "project_id" | "equity_sought">;
type Name = { title: string; ref: string };
type News = Pick<Tables<"news_item">, "id" | "title" | "title_en" | "url" | "published_at" | "publisher">;
type Data = { listings: Listing[]; interests: Interest[]; offers: Offer[]; incoming: AccessRequestRow[]; outgoing: AccessRequestRow[]; teasers: Map<string, Name>; news: News[] };

const TILE_ICONS: LucideIcon[] = [Briefcase, Building2, Banknote, HandCoins];
const GATES: { key: keyof GateCounts; label: string; investor: string; developer: string }[] = [
  { key: "qualification", label: "Qualification", investor: "Requests you sent. Sending one needs a completed mandate.", developer: "Requests received on your projects." },
  { key: "acceptance", label: "Acceptance", investor: "Requests a developer accepted.", developer: "Requests you accepted." },
  { key: "dataRoom", label: "Data room", investor: "Data rooms opened to you.", developer: "Data rooms you released." },
];

function GateColumn({ title, link, linkLabel, counts, side }: { title: string; link: string; linkLabel: string; counts: GateCounts; side: "investor" | "developer" }) {
  return <div className="min-w-0 rounded-xl border border-border bg-card p-5">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h3 className="font-display text-base font-semibold">{title}</h3>
      <Link to={link} className="text-[13px] font-medium text-primary hover:underline">{linkLabel}</Link>
    </div>
    <ol className="mt-4 divide-y divide-border">{GATES.map((gate, index) => <li key={gate.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3">
      <div className="min-w-0"><p className="text-sm font-semibold text-foreground">{index + 1}. {gate.label}</p><p className="mt-0.5 text-xs text-muted-foreground">{gate[side]}</p></div>
      <p className="font-display text-2xl font-bold text-foreground">{counts[gate.key]}</p>
    </li>)}</ol>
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
  return <div className="workspace-container space-y-8">
    <header><h1 className="font-display text-3xl font-semibold">Overview</h1><p className="mt-2 text-sm text-muted-foreground">Where you stand as an investor and as a developer, and what is waiting on you.</p></header>
    {error && <p role="alert" className="text-sm text-destructive">Your activity could not be loaded. Please refresh before making a decision.</p>}
    {!data ? (!error && <div role="status" aria-label="Loading your overview" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-lg" />)}</div>) : <>
      <section aria-label="Your position" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{tiles.map((tile, index) => {
        const Icon = TILE_ICONS[index] ?? Briefcase;
        return <div key={tile.label} className="min-w-0 rounded-lg border border-border bg-card p-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-foreground"><Icon className="h-[18px] w-[18px]" aria-hidden="true" /></span>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{tile.label}</p>
          <p className={cn("mt-1 break-words font-display", tile.absent ? "text-base font-semibold text-muted-foreground" : "text-2xl font-bold text-foreground")}>{tile.value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{tile.caption}</p>
        </div>;
      })}</section>

      <section aria-labelledby="waiting-on-you" className="rounded-xl border-2 border-primary bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="waiting-on-you" className="font-display text-2xl font-semibold">Waiting on you</h2>
          {waiting.length > 0 && <p className="text-sm text-muted-foreground">{waiting.length} {waiting.length === 1 ? "item" : "items"}</p>}
        </div>
        {!waiting.length ? <p className="mt-2 text-sm text-muted-foreground">Nothing is waiting on you.</p> : <ul className="mt-3 divide-y divide-border">{waiting.map((item) => <li key={item.id} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">{item.project}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{item.ask}</p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{item.waited}</p>
          </div>
          <Button asChild><Link to={item.to}>{item.action}<ArrowRight className="h-4 w-4" /></Link></Button>
        </li>)}</ul>}
      </section>

      <section aria-labelledby="your-gates">
        <h2 id="your-gates" className="font-display text-xl font-semibold">Your requests at each gate</h2>
        <p className="mb-4 mt-1 text-sm text-muted-foreground">Your own counts, on both sides.</p>
        <div className="grid gap-5 lg:grid-cols-2">
          <GateColumn title="As an investor" link="/app/investing" linkLabel="Open Investing" counts={gateCounts(data.outgoing)} side="investor" />
          <GateColumn title="As a developer" link="/app/listing" linkLabel="Open Listing" counts={gateCounts(data.incoming)} side="developer" />
        </div>
      </section>

      {data.news.length > 0 && <section aria-labelledby="market-news">
        <h2 id="market-news" className="mb-2 font-display text-lg font-semibold">News in your markets</h2>
        <ul className="divide-y divide-border">{data.news.map((item) => <li key={item.id} className="py-2.5">
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-primary underline">{item.title_en || item.title}</a>
          <p className="mt-0.5 text-xs text-muted-foreground">{item.publisher} · {item.published_at.slice(0, 10)}</p>
        </li>)}</ul>
      </section>}
    </>}
  </div>;
}
