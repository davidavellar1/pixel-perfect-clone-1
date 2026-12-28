import { ArrowRight, Flame, Heart, Lock, MapPin } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useWatchlist } from "@/hooks/useWatchlist";
import { useCountryLibrary } from "@/hooks/useCountryProfile";
import { toast } from "sonner";
import type { ProjectListing } from "@/hooks/useProjectListings";
import { isGranted } from "@/lib/access";
import { capacityBand, capexBand } from "@/lib/bands";
import { countryFacts } from "@/lib/countryProfile";
import { cardStat, offtakeStat, technologyAccent, type CardStat } from "@/lib/opportunityCard";

interface ProjectCardProps { project: ProjectListing; context: "public" | "app"; onWatchlistChange?: (watchlisted: boolean) => void; }

const caps = "text-[10px] font-semibold uppercase tracking-wide text-muted-foreground";
const chip = "rounded-full px-2.5 py-1 text-[10px] font-semibold";

const Stat = ({ label, stat }: { label: string; stat: CardStat }) => <div className="min-w-0">
  <dt className={caps}>{label}</dt>
  <dd className={cn("mt-1 break-words", stat.absent ? "text-xs text-muted-foreground" : "font-display text-sm font-semibold text-foreground")}>{stat.text}</dd>
</div>;

const ProjectCard = ({ project, context, onWatchlistChange }: ProjectCardProps) => {
  const { user } = useAuth();
  const revealed = isGranted(project.accessState);
  // Exact figures only after the developer accepted this investor; everything else stays banded.
  const exact = context === "app" && revealed && project.exactFiguresAvailable;
  const watchlist = useWatchlist();
  const library = useCountryLibrary();
  const watchlisted = watchlist.has(project.id);
  const toggleWatchlist = async () => {
    if (!user) return;
    if (watchlisted) {
      const result = await watchlist.remove(project.id);
      if (!result.ok) { toast.error(result.error); return; }
      toast.success("Removed from watchlist", { action: { label: "Undo", onClick: () => { void watchlist.add(project.id); } } });
      onWatchlistChange?.(false);
    } else {
      const result = await watchlist.add(project.id);
      if (!result.ok) { toast.error(result.error); return; }
      toast.success("Added to watchlist");
      onWatchlistChange?.(true);
    }
  };
  const title = revealed ? project.title : `${project.teaserTitle}, ${project.region}`;
  const stats = [
    { label: "Capacity", stat: cardStat("stage.capacity", project.stage, exact && project.capacityMw > 0 ? `${project.capacityMw} MW` : project.capacityBand ?? (project.capacityMw > 0 ? capacityBand(project.capacityMw) : null)) },
    { label: "Capex", stat: cardStat("stage.capex", project.stage, exact && project.capex !== null ? `EUR ${project.capex.toLocaleString("en-GB")}` : project.capexBand ?? capexBand(project.capex)) },
    { label: "Minimum ticket", stat: cardStat("stage.minTicket", project.stage, exact && project.minTicket !== null ? `EUR ${project.minTicket.toLocaleString("en-GB")}` : project.minTicketBand) },
  ];
  const offtake = offtakeStat(project.stage, project.offtakeLoadPct);
  const regime = library ? countryFacts(library.get(project.countryCode ?? "") ?? null).find((fact) => fact.key === "regulatory_regime") : null;
  const href = context === "app" ? `/app/projects/${project.publicRef}` : "/sign-up";
  return <article className="flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card shadow-card transition-shadow hover:shadow-card-hover">
    <div className={cn("h-1", technologyAccent(project.technology))} aria-hidden="true" />
    <div className="flex flex-1 flex-col p-5">
      <div className="flex flex-wrap gap-1.5">
        <span className={cn(chip, "bg-secondary text-secondary-foreground")}>{project.category}</span>
        <span className={cn(chip, "bg-muted text-muted-foreground")}>{project.stage}</span>
        {revealed && <span className={cn(chip, "bg-success-soft text-success")}>Identity granted</span>}
      </div>
      <h3 className="mt-3 line-clamp-2 min-h-[2lh] shrink-0 font-display text-lg font-semibold leading-6 text-foreground">
        <Link to={href} className="rounded-sm outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-ring">{title}</Link>
      </h3>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{project.region}</p>
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground"><Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{project.technology}</p>
      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4">{stats.map((item) => <Stat key={item.label} {...item} />)}</dl>
      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className={caps}>Offtake committed</p>
          <p className={offtake.absent ? "text-right text-xs text-muted-foreground" : "font-display text-sm font-semibold text-foreground"}>{offtake.text}</p>
        </div>
        {offtake.pct !== null && <>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Offtake committed, percent of design load" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(offtake.pct)}>
            <div className="h-full rounded-full bg-primary" style={{ width: `${offtake.pct}%` }} />
          </div>
          <p className="mt-1 text-[10px] text-muted-foreground">Percent of design load, developer-stated</p>
        </>}
      </div>
      <p className="mt-4 flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
        <span className={cn(chip, "shrink-0 bg-info-soft text-info-foreground")}>LIBRARY</span>
        {regime && <span className="truncate" title={regime.value ?? regime.absence ?? undefined}>
          <span className="sr-only">Regulatory regime: </span>{regime.value ?? regime.absence}
        </span>}
      </p>
      <p className="mb-4 mt-3 text-[11px] text-muted-foreground">{project.transactionTermsPublished ? "Transaction terms published" : "Terms not yet published, expressions of interest are indicative"}</p>
      <div className="mt-auto flex items-center gap-2">
        <Button className="flex-1 justify-between" asChild><Link to={href}>{context === "public" ? "Create account" : "View project"}<ArrowRight className="h-4 w-4" /></Link></Button>
        {context === "app" && <Button type="button" variant="outline" size="icon" aria-label={watchlisted ? "Remove from watchlist" : "Add to watchlist"} aria-pressed={watchlisted} title={watchlisted ? "Remove from watchlist" : "Add to watchlist"} onClick={toggleWatchlist}><Heart className={cn("h-4 w-4", watchlisted && "fill-accent text-accent")} /></Button>}
      </div>
      {!revealed && <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground"><Lock className="h-3 w-3" aria-hidden="true" />Identity opens only after developer acceptance</p>}
    </div>
  </article>;
};
export default ProjectCard;
