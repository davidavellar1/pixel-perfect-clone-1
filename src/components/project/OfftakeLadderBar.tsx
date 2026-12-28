import { LADDER_TIERS, asOfLine, committedBuildingCount, committedBuildingPct, committedLoadPct, type LadderRecord } from "@/data/investorGrade";
import { designLoadSegments } from "@/lib/figureDisclosure";
import { Absent, BarRow, Bars, Pill, RecordCard, Src } from "./record";

const FILL = ["bg-success", "bg-accent", "bg-ladder-negotiation"];

/**
 * Offtake commitment ladder, one bar per tier on the design-load basis, with the building
 * counts beside each tier. Committed means contracted plus signed connection agreements.
 */
const OfftakeLadderBar = ({ ladder, locked = false }: { ladder: LadderRecord | null; locked?: boolean }) => {
  if (!ladder) return <RecordCard title="Offtake ladder">
    <Absent>{locked ? "Opens when the developer accepts your request." : "The developer has not stated a commitment ladder for this project yet. Counts and load shares appear here once entered."}</Absent>
  </RecordCard>;
  const tiers = [
    { ...LADDER_TIERS[0], count: ladder.contracted_count, load: ladder.contracted_load_pct == null ? null : Number(ladder.contracted_load_pct) },
    { ...LADDER_TIERS[1], count: ladder.signed_connection_count, load: ladder.signed_connection_load_pct == null ? null : Number(ladder.signed_connection_load_pct) },
    { ...LADDER_TIERS[2], count: ladder.in_negotiation_count, load: ladder.in_negotiation_load_pct == null ? null : Number(ladder.in_negotiation_load_pct) },
  ];
  // Unstated tiers take no width and are never labelled as zero.
  const { remainder } = designLoadSegments(tiers.map((tier) => tier.load ?? 0));
  const committedCount = committedBuildingCount(ladder);
  const committedLoad = committedLoadPct(ladder);
  const buildingPct = committedBuildingPct(ladder);
  return <RecordCard title="Offtake ladder" pill={committedLoad !== null ? <Pill tone="ok">{committedLoad}% of design load committed</Pill> : undefined}>
    <Bars>
      {tiers.map((tier, index) => <BarRow key={tier.key} label={tier.label} value={tier.load === null ? <Absent>Not provided</Absent> : `${tier.load}%`} share={tier.load} fill={FILL[index] ?? "bg-primary"} note={tier.count != null ? `${tier.count} buildings` : undefined} />)}
      <BarRow label="Uncommitted" value={`${remainder}%`} share={remainder} fill="bg-muted-foreground/40" />
    </Bars>
    <Src><b>Developer-stated.</b> Bars are percent of design load. By count: {committedCount !== null ? `${committedCount}${ladder.total_buildings ? ` of ${ladder.total_buildings}` : ""} buildings committed${buildingPct !== null ? `, ${buildingPct.toFixed(0)}% of buildings` : ""}` : "no building count stated"}. Committed means contracted plus signed connection agreements. {asOfLine("Ladder", ladder.as_of)}.</Src>
  </RecordCard>;
};

export default OfftakeLadderBar;
