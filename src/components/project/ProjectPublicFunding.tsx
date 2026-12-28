import { Link } from "@/lib/router-compat";
import type { ProjectDetail } from "@/lib/blankProject";
import { publicFundingTotal } from "@/lib/figureDisclosure";
import { fundingAssumptionLines } from "@/lib/submission/disclosures";
import { Dl, DlRow, Src } from "./record";

/** Public funding the developer has recorded on this project: programme, amount and status per line. */
export default function ProjectPublicFunding({ project, context = "app" }: { project: ProjectDetail; context?: "public" | "app" }) {
  const funding = project.publicFunding ?? [];
  if (!funding.length) return null;
  const assumptions = fundingAssumptionLines(project.submission ?? null);
  return <>
    {funding.map((fund, index) => <Dl key={`${fund.source}-${index}`} className={index ? "mt-2 border-t border-border pt-2" : ""}>
      <DlRow label="Programme">{fund.source}</DlRow>
      {fund.amount && <DlRow label="Amount">{fund.amount}</DlRow>}
      {fund.status && <DlRow label="Status"><span className="first-letter:uppercase">{fund.status}</span></DlRow>}
    </Dl>)}
    <Src><b>Developer-stated.</b>{funding.some((fund) => fund.numericAmount != null) ? ` Public co-financing recorded: ${new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(publicFundingTotal(funding))}.` : ""} {assumptions.join(" ")} <Link to={context === "app" ? "/app/public-funding" : "/public-funding"} className="font-semibold text-primary underline">Public funding hub</Link></Src>
  </>;
}
