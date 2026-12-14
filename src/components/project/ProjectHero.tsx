import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Link } from "@/lib/router-compat";
import { ProjectDetail } from "@/lib/blankProject";
import { MapPin, Heart, Share2, FileText, CheckSquare } from "lucide-react";
import { asOfLine, committedBuildingPct, committedLoadPct, eur, type InvestorGradeBundle } from "@/data/investorGrade";

interface ProjectHeroProps {
  project: ProjectDetail;
  onRequestAccess: () => void;
  loadingAuth: boolean;
  grade?: InvestorGradeBundle;
  granted?: boolean;
  asOf?: { financial?: string | null; technical?: string | null; regulatory?: string | null };
  ctaLabel?: string;
  /** The signed-in developer owns this listing: show Manage listing instead of an access button. */
  isOwner?: boolean;
  /** Access is already granted or the mandate check is still loading. */
  ctaDisabled?: boolean;
  /** Database id of the project; the watchlist button is shown only when it is known. */
  projectId?: string;
  watchlisted?: boolean;
  watchlistBusy?: boolean;
  onToggleWatchlist?: () => void;
}

const ProjectHero = ({ project, onRequestAccess, loadingAuth, grade, granted = false, asOf, ctaLabel, isOwner = false, ctaDisabled = false, projectId, watchlisted = false, watchlistBusy = false, onToggleWatchlist }: ProjectHeroProps) => {
  const ladder = granted ? grade?.ladder ?? null : null;
  const loadPct = committedLoadPct(ladder);
  const buildingPct = committedBuildingPct(ladder);
  const metrics = [
    { label: "Capacity", value: project.capacity },
    { label: "Total capex", value: project.capex },
    {
      label: "Offtake committed",
      value:
        loadPct === null
          ? null
          : `${loadPct}% of design load${buildingPct !== null ? `, ${buildingPct.toFixed(0)}% of buildings` : ""}`,
    },
    { label: "Equity sought", value: !granted || grade?.transaction?.equity_sought == null ? null : eur(grade.transaction.equity_sought) },
  ].filter((metric): metric is { label: string; value: string } => Boolean(metric.value));
  return (
    <div className="border-b border-border bg-foreground text-primary-foreground">
      <div className="mx-auto max-w-workspace px-5 pb-14 pt-10">

        {/* Title */}
        <h1 className="mb-3 font-display text-3xl font-semibold leading-tight text-primary-foreground md:text-4xl">
          {project.title}
        </h1>

        {/* Location & Project Type */}
        <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-primary-foreground/60">
          <span className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-destructive" />
            {project.location}
          </span>
          <span className="text-primary-foreground/30">|</span>
          <span className="flex items-center gap-1.5">
            <FileText className="w-4 h-4" />
            Project Type: {project.badge}
          </span>
        </div>

        {/* Badges */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <span className="rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3 py-1.5 text-xs font-medium text-primary-foreground">
            Technology: {project.technology}
          </span>
          <span className="rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3 py-1.5 text-xs font-medium text-primary-foreground">
            Stage: {project.stage}
          </span>
          {project.publicSupport && (
            <span className="text-xs font-medium px-3 py-1.5 rounded-full border border-success-border bg-success-soft text-success flex items-center gap-1.5">
              <CheckSquare className="w-3.5 h-3.5" />
              Public funding committed
            </span>
          )}
        </div>

        {/* Header metrics */}
        <div className="mb-3 grid gap-4 rounded-lg border border-primary-foreground/15 bg-primary-foreground/5 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric) => (
            <div key={metric.label}>
              <p className="text-[11px] uppercase text-primary-foreground/60">{metric.label}</p>
              <p className="mt-1 text-lg font-semibold text-primary-foreground">{metric.value}</p>
            </div>
          ))}
        </div>
        <p className="mb-6 text-xs text-primary-foreground/50">
          {asOf?.financial && <>{asOfLine("Financial information", asOf.financial)}. </>}
          {asOf?.technical && <>{asOfLine("Technical information", asOf.technical)}. </>}
          All figures are developer-stated.
        </p>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-3">
          {isOwner ? (
            <Button asChild className="rounded-md bg-accent px-6 font-semibold text-accent-foreground hover:bg-accent/90">
              <Link to="/app/listing">Manage listing</Link>
            </Button>
          ) : (
            <Button
              onClick={onRequestAccess}
              disabled={loadingAuth || ctaDisabled}
              className="rounded-md bg-accent px-6 font-semibold text-accent-foreground hover:bg-accent/90"
            >
              {ctaLabel ?? "Express interest"}
            </Button>
          )}
          {projectId && onToggleWatchlist && (
            <Button variant="hero-outline" onClick={onToggleWatchlist} disabled={watchlistBusy} aria-pressed={watchlisted}>
              <Heart className={cn("w-4 h-4 mr-2", watchlisted && "fill-current")} />
              {watchlisted ? "Saved to watchlist" : "Add to watchlist"}
            </Button>
          )}
          <Button variant="hero-outline" onClick={async () => {
            try {
              if (navigator.share) await navigator.share({ title: project.title, url: window.location.href });
              else { await navigator.clipboard.writeText(window.location.href); toast.success("Project link copied"); }
            } catch { /* Cancelled sharing does not change the listing. */ }
          }}>
            <Share2 className="w-4 h-4 mr-2" />
            Share
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProjectHero;
