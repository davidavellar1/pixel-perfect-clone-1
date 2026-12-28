import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Layout primitives of the project record. Every tab is built from these so headings, rules,
 * figures and source lines share one rhythm: a 13px header band, a 16px body, 16px between cards.
 */
export const SERIES = ["bg-primary", "bg-accent", "bg-warning", "bg-success", "bg-foreground", "bg-muted-foreground", "bg-info"] as const;
export const seriesClass = (index: number) => SERIES[index % SERIES.length] ?? "bg-primary";

type Tone = "plain" | "ok" | "warn" | "accent";
const PILL_TONE: Record<Tone, string> = {
  plain: "border-border text-muted-foreground",
  ok: "border-success-border bg-success-soft text-success",
  warn: "border-warning-border bg-warning-soft text-warning-foreground",
  accent: "border-primary/20 bg-primary/10 text-primary",
};

export function Pill({ tone = "plain", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cn("inline-block whitespace-nowrap rounded-full border px-[9px] py-0.5 text-[10.5px] leading-[1.5]", PILL_TONE[tone], className)}>{children}</span>;
}

export function RecordCard({ title, pill, children, className, bodyClassName }: { title?: ReactNode; pill?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return <section className={cn("min-w-0 rounded-xl border border-border bg-card shadow-card", className)}>
    {title && <header className="flex items-center gap-2.5 border-b border-border px-4 py-[13px]">
      <h2 className="min-w-0 flex-1 font-display text-[13.5px] font-semibold leading-normal text-foreground">{title}</h2>
      {pill}
    </header>}
    <div className={cn("p-4", bodyClassName)}>{children}</div>
  </section>;
}

/** Two equal columns from lg up, 16px apart. */
export function Grid2({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid gap-4 lg:grid-cols-2", className)}>{children}</div>;
}

/** A typed absence, set quieter than a value. */
export function Absent({ children }: { children: ReactNode }) {
  return <span className="text-[12.5px] font-normal text-muted-foreground">{children}</span>;
}

export type Read = { label: string; value: ReactNode; absent?: boolean };
/** Figures above their small-caps labels, in as many columns as fit. */
export function Reads({ items, className }: { items: Read[]; className?: string }) {
  return <dl className={cn("grid grid-cols-[repeat(auto-fit,minmax(104px,1fr))] gap-2.5", className)}>
    {items.map((item) => <div key={item.label} className="flex min-w-0 flex-col-reverse justify-end">
      <dt className="mt-0.5 text-[10px] uppercase leading-[1.4] tracking-[.07em] text-muted-foreground">{item.label}</dt>
      <dd className={item.absent ? "text-[12.5px] text-muted-foreground" : "break-words font-display text-sm font-semibold tabular-nums text-foreground"}>{item.value}</dd>
    </div>)}
  </dl>;
}

export function Dl({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn("grid", className)}>{children}</dl>;
}
/** Label left at a fixed width, value right, top-aligned, with a rule beneath every row but the last. */
export function DlRow({ label, children, sub, dense = false }: { label: ReactNode; children: ReactNode; sub?: ReactNode; dense?: boolean }) {
  return <div className={cn("flex items-start gap-3.5 border-b border-border last:border-0", dense ? "py-1.5 text-[11.5px]" : "py-[9px] text-[13px]")}>
    <dt className={cn("w-[42%] shrink-0 font-medium text-muted-foreground", dense ? "max-w-[150px]" : "max-w-[170px] text-[12.5px]")}>{label}</dt>
    <dd className="min-w-0 flex-1 break-words text-foreground">{children}{sub && <span className="mt-0.5 block text-[11px] text-muted-foreground">{sub}</span>}</dd>
  </div>;
}

/** The source and as-of line beneath a section. */
export function Src({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("mt-[7px] text-[10.5px] leading-[1.45] text-muted-foreground [&_b]:font-semibold [&_b]:text-foreground", className)}>{children}</p>;
}

/** Small label above a chart or a group of bars. */
export function Caption({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-[11px] text-muted-foreground", className)}>{children}</p>;
}

export function Bars({ children, tight = false }: { children: ReactNode; tight?: boolean }) {
  return <div className={cn("grid", tight ? "gap-[9px]" : "gap-[11px]")}>{children}</div>;
}
export function BarRow({ label, value, share, fill = "bg-primary", style, faded = false, note }: { label: ReactNode; value: ReactNode; share: number | null; fill?: string; style?: CSSProperties; faded?: boolean; note?: ReactNode }) {
  return <div>
    <div className="mb-[5px] flex justify-between gap-3 text-[12.5px]"><span className="min-w-0">{label}</span><b className="shrink-0 font-display font-semibold tabular-nums">{value}</b></div>
    <div className="h-[9px] overflow-hidden rounded-[5px] bg-border">
      {share !== null && <span className={cn("block h-full rounded-[5px]", fill, faded && "opacity-40")} style={{ ...style, width: `${Math.max(0, Math.min(100, share))}%` }} />}
    </div>
    {note && <p className="mt-1 text-[11px] text-muted-foreground">{note}</p>}
  </div>;
}

export type Part = { label: string; share: number; value?: ReactNode; fill?: string; color?: string };
/** A thin stacked bar with its key beneath: square, label, figure. */
export function Seg({ parts, label, tall = false }: { parts: Part[]; label: string; tall?: boolean }) {
  return <div role="img" aria-label={label} className={cn("flex gap-0.5 overflow-hidden", tall ? "h-[26px] rounded-[7px]" : "h-2.5 rounded-[5px]")}>
    {parts.filter((part) => part.share > 0).map((part, index) => <span key={`${part.label}-${index}`} className={cn("block h-full rounded-sm", part.color ? "" : part.fill ?? seriesClass(index))} style={{ flexGrow: part.share, flexBasis: 0, ...(part.color ? { backgroundColor: part.color } : {}) }} />)}
  </div>;
}
export function Key({ parts }: { parts: Part[] }) {
  return <ul className="mt-[11px] grid gap-1.5">
    {parts.map((part, index) => <li key={`${part.label}-${index}`} className="flex items-center gap-[9px] text-[12.5px]">
      <span aria-hidden="true" className={cn("h-[9px] w-[9px] flex-none rounded-sm", part.color ? "" : part.fill ?? seriesClass(index))} style={part.color ? { backgroundColor: part.color } : undefined} />
      <span className="min-w-0 flex-1 text-muted-foreground">{part.label}</span>
      {part.value != null && <b className="font-display text-[12.5px] font-semibold tabular-nums">{part.value}</b>}
    </li>)}
  </ul>;
}
/** Inline legend for a tall mix bar. */
export function Legend({ parts }: { parts: Part[] }) {
  return <ul className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-muted-foreground">
    {parts.map((part, index) => <li key={`${part.label}-${index}`} className="flex items-center gap-1.5">
      <span aria-hidden="true" className={cn("h-[9px] w-[9px] rounded-sm", part.fill ?? seriesClass(index))} />{part.label}{part.value != null && <> {part.value}</>}
    </li>)}
  </ul>;
}

/** Headline tile: small-caps label, one large figure, a caption beneath. Padding 15px by 16px, as the cards. */
export function Tile({ label, value, caption, absent = false }: { label: string; value: ReactNode; caption?: ReactNode; absent?: boolean }) {
  return <div className="min-w-0 rounded-xl border border-border bg-card px-4 py-[15px]">
    <p className="text-[10px] uppercase leading-[1.5] tracking-[.07em] text-muted-foreground">{label}</p>
    <p className={cn("mb-0.5 mt-[7px] break-words font-display", absent ? "text-[13px] leading-[27px] text-muted-foreground" : "text-[27px] font-semibold leading-none tracking-[-.03em] tabular-nums text-foreground")}>{value}</p>
    {caption && <p className="mt-[9px] text-[11px] leading-[1.45] text-muted-foreground">{caption}</p>}
  </div>;
}

/** Shared table cell classes: 8px beneath the header rule, 9px rows, top-aligned, figures right-aligned. */
export const TH = "pb-2 pr-3 text-left align-bottom text-[10.5px] font-semibold uppercase tracking-[.07em] text-muted-foreground";
export const TD = "py-[9px] pr-3 align-top";
