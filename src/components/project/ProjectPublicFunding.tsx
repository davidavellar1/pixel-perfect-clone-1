import { Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import type { ProjectDetail } from "@/lib/blankProject";
import { publicFundingTotal } from "@/lib/figureDisclosure";

/** Public funding the developer has recorded on this project. Renders nothing when there are no rows. */
export default function ProjectPublicFunding({ project, context = "app" }: { project: ProjectDetail; context?: "public" | "app" }) {
  const funding = project.publicFunding ?? [];
  if (!funding.length) return null;
  return <div className="rounded-xl border border-info bg-info-soft p-6">
    <div className="space-y-3">
      {funding.map((fund) => <div key={fund.source} className="flex items-center justify-between gap-4">
        <span className="text-sm text-info">{fund.source}</span>
        <span className="text-sm font-bold text-info">{[fund.amount, fund.status].filter(Boolean).join(" - ")}</span>
      </div>)}
    </div>
    {funding.some((fund) => fund.numericAmount != null) && <p className="mt-3 text-xs leading-relaxed text-info">
      Developer-stated public co-financing: {new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(publicFundingTotal(funding))}.
    </p>}
    <Button variant="outline" className="mt-4 rounded-full border-info text-info hover:bg-info-soft" asChild>
      <Link to={context === "app" ? "/app/public-funding" : "/public-funding"}>Explore public funding hub</Link>
    </Button>
  </div>;
}
