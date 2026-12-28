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
import { CATEGORY_LABEL } from "@/lib/news/format";
import { cn } from "@/lib/utils";
import type { Tables } from "@/integrations/supabase/types";

type Listing = Pick<Tables<"project">, "id" | "title" | "country_code" | "public_ref" | "visibility" | "lifecycle_stage" | "asked_fields">;
type Interest = Pick<Tables<"project_interest">, "project_id" | "stage" | "indicated_commitment">;
type Offer = Pick<Tables<"project_transaction">, "project_id" | "equity_sought">;
type Name = { title: string; ref: string };
type News = Pick<Tables<"news_item">, "id" | "title" | "title_en" | "url" | "published_at" | "publisher" | "category">;
type Data = { listings: Listing[]; interests: Interest[]; offers: Offer[]; incoming: AccessRequestRow[]; outgoing: AccessRequestRow[]; teasers: Map<string, Name>; news: News[] };

const GATES: { key: keyof GateCounts; investor: string; developer: string }[] = [
  { key: "qualification", investor: "You expressed interest", developer: "Expressed interest" },
  { key: "acceptance", investor: "Developer accepted you", developer: "You accepted" },
  { key: "dataRoom", investor: "Data room granted", developer: "You opened the data room" },
];
const GATE_FILL = ["bg-foreground", "bg-primary", "bg-accent"];
const NEWS_TAG: Partial<Record<News["category"], string>> = { funding: "bg-warning-soft text-warning-foreground", policy: "bg-success-soft text-success" };

/** One side of the account: each gate as a bar measured against the first gate's count. */
function GateColumn({ title, swatch, link, linkLabel, counts, side, note }: { title: string; swatch: string; link: string; linkLabel: string; counts: GateCounts; side: "investor" | "developer"; note: string }) {
  const base = counts.qualification;
  return <div className="min-w-0">
    <div className="mb-[13px] flex items-center gap-2 border-b border-border pb-[11px]">
      <span aria-hidden="true" className={cn("h-[9px] w-[9px] flex-none rounded-sm", swatch)} />
      <h3 className="min-w-0 flex-1 text-[11.5px] font-semibold text-muted-foreground">{title}</h3>
      <Link to={link} className="shrink-0 text-[11.5px] font-semibold text-primary hover:underline">{linkLabel}</Link>
    </div>
    <Bars tight>{GATES.map((gate, index) => <BarRow key={gate.key} label={gate[side]} value={counts[gate.key]} share={base > 0 ? counts[gate.key] / base * 100 : null} fill={GATE_FILL[index] ?? "bg-primary"} />)}</Bars>
    <Src>{note}</Src>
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
        const news = countries.length ? await supabase.from("news_item").select("id,title,title_en,url,published_at,publisher,category").eq("hidden", false).gte("relevance", MIN_NEWS_RELEVANCE).overlaps("country_codes", countries).order("published_at", { ascending: false }).limit(3) : { data: [], error: null };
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
  const longest = Math.max(0, ...waiting.map((item) => item.days));
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  return <div className="workspace-container">
    <header className="mb-5">
      <p className="font-display text-[10.5px] font-semibold uppercase tracking-[.16em] text-primary">{today}</p>
      <h1 className="mt-1.5 text-balance font-display text-2xl font-bold tracking-[-.025em]">Where you stand, and what is waiting on you</h1>
      <p className="mt-[5px] max-w-[70ch] text-[13.5px] text-muted-foreground">You can act on both sides here. This page is the only one that shows them together.</p>
    </header>
    {error && <p role="alert" className="mb-4 text-sm text-destructive">Your activity could not be loaded. Please refresh before making a decision.</p>}
    {!data ? (!error && <div role="status" aria-label="Loading your overview" className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[104px] w-full rounded-xl" />)}</div>) : <div className="grid gap-4">
      <section aria-label="Your position" className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">{tiles.map((tile) => <Tile key={tile.label} label={tile.label} value={tile.value} caption={tile.caption} absent={tile.absent} />)}</section>

      <RecordCard title="Waiting on you" pill={waiting.length > 0 ? <Pill tone="warn">{waiting.length} open</Pill> : undefined} bodyClassName="px-4 pb-4 pt-2">
        {!waiting.length ? <p className="py-[11px]"><Absent>Nothing is waiting on you.</Absent></p> : <ul>{waiting.map((item) => <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 border-b border-border py-[11px] last:border-0 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          <div className="min-w-0">
            <b className="block break-words text-[12.5px] font-semibold">{item.project}</b>
            <span className="mt-0.5 block text-[11.5px] text-muted-foreground">{item.ask}</span>
            <span aria-hidden="true" className="mt-[7px] block h-[3px] overflow-hidden rounded-sm bg-border"><span className={cn("block h-full rounded-sm", item.days >= 5 ? "bg-warning" : "bg-accent")} style={{ width: `${longest > 0 ? item.days / longest * 100 : 0}%` }} /></span>
          </div>
          <span title={item.waited} className={cn("whitespace-nowrap rounded-md border px-2 py-[3px] font-display text-xs tabular-nums", item.days >= 5 ? "border-warning-border bg-warning-soft text-warning-foreground" : "border-border bg-muted text-muted-foreground")}><span className="sr-only">{item.waited}</span><span aria-hidden="true">{item.days} d</span></span>
          <Button size="sm" asChild className="col-span-2 justify-self-start sm:col-span-1 sm:justify-self-end"><Link to={item.to}>{item.action}</Link></Button>
        </li>)}</ul>}
        <Src><b>The bar is the clock, not a score.</b> It fills toward the longest any of these has waited, in working days. Silence never accepts.</Src>
      </RecordCard>

      <RecordCard title="Both sides of your account" pill={<Pill>All requests to date</Pill>}>
        <div className="grid gap-7 lg:grid-cols-2">
          <GateColumn title="As developer, requests on your listings" swatch="bg-foreground" link="/app/listing" linkLabel="Open Listing" counts={gateCounts(data.incoming)} side="developer" note="Computed from access requests on your listings. Acceptance and the data room are two separate decisions, and both are yours." />
          <GateColumn title="As investor, your access across the market" swatch="bg-primary" link="/app/investing" linkLabel="Open Investing" counts={gateCounts(data.outgoing)} side="investor" note="Computed from the access requests you sent. Each bar is measured against that count. The data room is a separate approval after acceptance." />
        </div>
      </RecordCard>

      {data.news.length > 0 && <RecordCard title="Market news" pill={<Button variant="outline" size="sm" asChild><Link to="/app/news">All news</Link></Button>} bodyClassName="px-4 pb-4 pt-2">
        <ul>{data.news.map((item) => <li key={item.id} className="border-b border-border last:border-0">
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-[13px] py-[11px] transition-[padding] duration-150 hover:pl-[5px]">
            <span className={cn("min-w-[58px] flex-none rounded-[5px] px-[7px] py-[3px] text-center text-[9px] font-semibold uppercase leading-[1.5] tracking-[.07em]", NEWS_TAG[item.category] ?? "bg-primary/10 text-primary")}>{CATEGORY_LABEL[item.category]}</span>
            <span className="min-w-0 flex-1"><b className="block text-[12.5px] font-semibold leading-[1.4] group-hover:text-primary">{item.title_en || item.title}</b><span className="mt-[3px] block text-[11px] text-muted-foreground">{[item.publisher, new Date(item.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "long" })].filter(Boolean).join(" \u00b7 ")}</span></span>
            <ArrowRight className="h-3.5 w-3.5 flex-none text-muted-foreground" aria-hidden="true" />
          </a>
        </li>)}</ul>
        <Src>Only items that touch a country of your listings or of projects you follow. Nothing here is a recommendation.</Src>
      </RecordCard>}
    </div>}
  </div>;
}
