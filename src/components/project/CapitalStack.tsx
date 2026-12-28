import type { ProjectDetail } from "@/lib/blankProject";
import { asOfLine, eur } from "@/data/investorGrade";
import { BarRow, Bars, Caption, Key, Pill, RecordCard, Seg, Src, type Part } from "./record";

const stackParts = (project: ProjectDetail): Part[] => {
  const stack = project.capitalStack ?? [];
  const parts: Part[] = stack.map((item) => ({ label: item.label, share: item.percentage, value: [item.amount, `${item.percentage}%`].filter(Boolean).join(" \u00b7 "), color: item.color }));
  const rest = Math.round((100 - stack.reduce((sum, item) => sum + item.percentage, 0)) * 10) / 10;
  if (rest > 0) parts.push({ label: "Not covered by the lines entered", share: rest, value: `${rest}%`, fill: "bg-border" });
  return parts;
};

/** Summary card: the developer-stated capital stack as one thin bar against capex, with its key. */
export default function CapitalStack({ project, numericCapex, asOf }: { project: ProjectDetail; numericCapex: number | null; asOf?: string | null }) {
  const parts = stackParts(project);
  if (!parts.length) return null;
  return <RecordCard title="Capital stack against capex" pill={numericCapex != null ? <Pill>{eur(numericCapex)} total</Pill> : undefined}>
    <Seg parts={parts} label={`Capital stack: ${parts.map((part) => `${part.label} ${part.share}%`).join(", ")}`} />
    <Key parts={parts} />
    <Src><b>Developer-stated</b> capital stack lines, shown against total capex.{asOf ? ` ${asOfLine("Financial information", asOf)}.` : ""} Lines carry no commitment status on this record.</Src>
  </RecordCard>;
}

/** Financial tab: one bar per capital stack line, each as its share of capex. */
export function CapitalSources({ project, numericCapex }: { project: ProjectDetail; numericCapex: number | null }) {
  const stack = project.capitalStack ?? [];
  return <>
    <Caption className="mb-[9px]">Sources{numericCapex != null ? ` \u00b7 ${eur(numericCapex)} total capex` : ""}</Caption>
    <Bars tight>{stack.map((item) => <BarRow key={item.label} label={item.description ? <>{item.label}<span className="text-muted-foreground"> {"\u00b7"} {item.description}</span></> : item.label} value={item.amount || `${item.percentage}%`} share={item.percentage} fill="" style={{ backgroundColor: item.color }} />)}</Bars>
  </>;
}
