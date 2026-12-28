import { BadgeEuro, Building2, FileCheck2, Landmark, Scale, Wallet, type LucideIcon } from "lucide-react";
import type { SubmissionDocument } from "@/lib/submission/stageSchema";
import { absenceCopy, resolveProjectField } from "@/lib/projectAbsence";
import { cn } from "@/lib/utils";
import { RecordCard, Src } from "./record";

/** Six structure facts from the developer's form answers. */
export const STRUCTURE_BOXES: { key: string; altKey?: string; label: string; icon: LucideIcon; answers: Record<string, string> }[] = [
  { key: "regulated", label: "Price regulated or capped", icon: Scale, answers: { yes: "Yes", no: "No" } },
  { key: "fundingPlan", label: "Public funding in the plan", icon: Landmark, answers: { none: "Not pursuing public funding", pursuing: "Pursuing public funding" } },
  { key: "sponsorAccounts", label: "Audited accounts, sponsor", icon: FileCheck2, answers: {} },
  { key: "vehicleAccounts", label: "Audited accounts, project vehicle", icon: Building2, answers: {} },
  { key: "sponsorDebt", label: "Existing debt, sponsor", icon: Wallet, answers: { yes: "Yes", no: "No" } },
  { key: "vehicleDebtDisclosure", altKey: "vehicleDebt", label: "Existing debt, project vehicle", icon: BadgeEuro, answers: { yes: "Yes", no: "No" } },
];

/** Negative answers are answers: they render muted, never hidden. */
export const NEGATIVE_ANSWERS = new Set(["no", "none", "Not available", "Vehicle not incorporated"]);

export function structureBoxValues(document: SubmissionDocument | null | undefined, stage: string) {
  return STRUCTURE_BOXES.map((box) => {
    const key = document?.answers[box.key]?.trim() ? box.key : box.altKey && document?.answers[box.altKey]?.trim() ? box.altKey : box.key;
    const raw = document?.answers[key]?.trim() || null;
    const resolved = resolveProjectField(`stage.${key}`, stage, raw, document?.askedFields);
    if (resolved.kind === "absence") return { ...box, text: absenceCopy(resolved, stage), muted: true, answered: false };
    return { ...box, text: box.answers[resolved.value] ?? resolved.value, muted: NEGATIVE_ANSWERS.has(resolved.value), answered: true };
  });
}

export default function StructureBoxes({ document, stage }: { document: SubmissionDocument | null | undefined; stage: string }) {
  const boxes = structureBoxValues(document, stage);
  return <RecordCard title="The shape of the deal">
    <dl className="grid grid-cols-1 gap-[9px] sm:grid-cols-2 lg:grid-cols-3">{boxes.map((box) => <div key={box.key} className="min-w-0 rounded-[10px] border border-border bg-background px-3 py-[11px]">
      <div className={cn("mb-[9px] flex h-[30px] w-[30px] items-center justify-center rounded-lg", box.muted ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary")}><box.icon className="h-4 w-4" aria-hidden="true" /></div>
      <div className="flex flex-col-reverse">
        <dt className="text-[10.5px] uppercase tracking-[.05em] text-muted-foreground">{box.label}</dt>
        <dd className={cn("break-words font-display text-[12.5px] font-semibold", box.muted ? "text-muted-foreground" : "text-foreground")}>{box.text}</dd>
      </div>
    </div>)}</dl>
    <Src><b>Developer-stated.</b> Negative answers are answers, not gaps.</Src>
  </RecordCard>;
}
