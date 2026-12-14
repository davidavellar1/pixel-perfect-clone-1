import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { MIN_NEWS_RELEVANCE } from "@/lib/news/policy";
import { Skeleton } from "@/components/ui/skeleton";
import NewsCategoryBadge from "./NewsCategoryBadge";
import { NEWS_ITEM_COLUMNS, relativeDate, type NewsCategory } from "@/lib/news/format";
import { countryName } from "@/lib/news/regions";

interface Row { id: string; url: string; title: string; title_en: string | null; publisher: string | null; published_at: string; category: NewsCategory }

const ProjectNewsCard = ({ projectId, countryCode }: { projectId: string; countryCode: string }) => {
  const [items, setItems] = useState<Row[] | null>(null);
  const cc = countryCode.trim().toUpperCase();

  useEffect(() => {
    let active = true;
    (async () => {
      // Links between news and this project are returned only to its owner or an accepted investor.
      const { data: links } = await supabase.rpc("news_project_links", { _project_id: projectId });
      const ids = [...new Set((links ?? []).map((link) => link.news_item_id))];
      const { data: related } = ids.length ? await supabase.from("news_item").select(NEWS_ITEM_COLUMNS)
        .in("id", ids).eq("hidden", false).gte("relevance", MIN_NEWS_RELEVANCE).order("published_at", { ascending: false }).limit(3) : { data: [] };
      const list: Row[] = (related ?? []) as Row[];
      if (active) setItems(list);
    })();
    return () => { active = false; };
  }, [projectId, cc]);

  if (items && items.length === 0) return null;

  return (
    <section className="border-t border-border py-6">
      <h3 className="mb-4 font-display text-base font-semibold text-foreground">Market news</h3>
      <ul className="space-y-4">
        {items === null
          ? [0, 1, 2].map((i) => <li key={i} className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-4 w-full" /><Skeleton className="h-3 w-32" /></li>)
          : items.map((item) => (
            <li key={item.id} className="space-y-1.5">
              <NewsCategoryBadge category={item.category} />
              <a href={item.url} target="_blank" rel="noopener noreferrer nofollow" className="block text-sm font-semibold text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded">
                {item.title_en || item.title}
              </a>
              <p className="text-xs text-muted-foreground">{item.publisher ?? "Source"} · {relativeDate(item.published_at)}</p>
            </li>
          ))}
      </ul>
      {/^[A-Z]{2}$/.test(cc) && (
        <Link to="/app/countries/$code" params={{ code: cc }} className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
          More from {countryName(cc)} →
        </Link>
      )}
    </section>
  );
};

export default ProjectNewsCard;
