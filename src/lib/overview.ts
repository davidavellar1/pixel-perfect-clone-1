import { effectiveState, eurCompact, isGranted, normaliseStage, slaStatus, workingDaysSince, type AccessRequestRow } from "./access";
import { absenceCopy, resolveProjectField } from "./projectAbsence";

type Interest = { project_id: string; stage: string; indicated_commitment: number | null };
type Listing = { id: string; visibility: string; lifecycle_stage: string; asked_fields: string[] | null };
type Offer = { project_id: string; equity_sought: number | null };

export type Tile = { label: string; value: string; caption: string; absent: boolean };

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * The four Overview tiles. Each is a count or a sum over the member's own rows:
 * - invested in: project_interest rows of this member at the closed stage;
 * - listed: project rows this member owns with visibility listed;
 * - committed: indicated_commitment summed over those closed project_interest rows;
 * - sought: project_transaction.equity_sought summed over those listed projects.
 * A side with no rows reads zero. Rows that exist without an amount read as a typed absence, never as zero.
 */
export function overviewTiles(input: { interests: readonly Interest[]; listings: readonly Listing[]; offers: readonly Offer[] }): Tile[] {
  const closed = input.interests.filter((row) => normaliseStage(row.stage) === "closed");
  const committed = closed.filter((row) => row.indicated_commitment != null);
  const listed = input.listings.filter((row) => row.visibility === "listed");
  const sought = listed.flatMap((listing) => {
    const amount = input.offers.find((offer) => offer.project_id === listing.id)?.equity_sought;
    return amount == null ? [] : [Number(amount)];
  });
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  const committedTile: Tile = !closed.length
    ? { label: "Capital committed", value: eurCompact(0), caption: "Indicated commitment on deals you closed here", absent: false }
    : !committed.length
    ? { label: "Capital committed", value: absenceCopy({ kind: "absence", reason: "not_provided" }, ""), caption: `No commitment recorded on your ${count(closed.length, "closed deal", "closed deals")}`, absent: true }
    : { label: "Capital committed", value: eurCompact(sum(committed.map((row) => Number(row.indicated_commitment)))), caption: `Indicated commitment on deals you closed here, recorded on ${committed.length} of ${count(closed.length, "closed deal", "closed deals")}`, absent: false };
  const unstated = listed.filter((listing) => !input.offers.some((offer) => offer.project_id === listing.id && offer.equity_sought != null))
    .map((listing) => ({ listing, absence: resolveProjectField("stage.equitySought", listing.lifecycle_stage, null, listing.asked_fields) }));
  const firstAbsence = unstated.find((row) => row.absence.kind === "absence" && row.absence.reason === "not_provided") ?? unstated[0];
  const seeking: Tile = !listed.length
    ? { label: "Capital being sought", value: eurCompact(0), caption: "Equity sought across your listed projects", absent: false }
    : !sought.length && firstAbsence && firstAbsence.absence.kind === "absence"
    ? { label: "Capital being sought", value: absenceCopy(firstAbsence.absence, firstAbsence.listing.lifecycle_stage), caption: `No equity amount stated on your ${count(listed.length, "listed project", "listed projects")}`, absent: true }
    : { label: "Capital being sought", value: eurCompact(sum(sought)), caption: `Equity sought, developer-stated, on ${sought.length} of ${count(listed.length, "listed project", "listed projects")}`, absent: false };
  return [
    { label: "Projects invested in", value: String(closed.length), caption: "Deals you closed with a developer introduced here", absent: false },
    { label: "Projects listed", value: String(listed.length), caption: "Your projects open to investors now", absent: false },
    committedTile,
    seeking,
  ];
}

export type WaitingItem = { id: string; project: string; ask: string; waited: string; to: string; action: string; days: number };
type ProjectName = { title: string; ref: string };

const waitedFor = (days: number) => (days === 0 ? "Waiting since today" : `Waiting ${count(days, "working day", "working days")}`);

/**
 * Items where this member is the blocker, from the same access_request state that drives the
 * Listing "Needs your answer" alert, plus a developer's question the member has not answered.
 * A request the developer paused with a question is the investor's to answer, not the developer's.
 */
export function waitingOnYou(input: {
  incoming: readonly AccessRequestRow[];
  outgoing: readonly AccessRequestRow[];
  own: ReadonlyMap<string, ProjectName>;
  teasers: ReadonlyMap<string, ProjectName>;
  now?: Date;
}): WaitingItem[] {
  const now = input.now ?? new Date();
  const items: WaitingItem[] = [];
  for (const request of input.incoming) {
    const project = input.own.get(request.project_id)?.title ?? "Your listing";
    if (effectiveState(request, now) === "pending") {
      const sla = slaStatus(request, now);
      if (sla.paused) continue;
      items.push({ id: `decide-${request.id}`, project, ask: "An investor asked for access. Accept or decline the request.", waited: waitedFor(sla.workingDays), days: sla.workingDays, to: `/app/access-requests?request=${request.id}`, action: "Review request" });
    } else if (request.state === "granted") {
      const days = workingDaysSince(request.decided_at ?? request.submitted_at ?? request.requested_at, now);
      items.push({ id: `room-${request.id}`, project, ask: "Access accepted, data room not yet released. Decide on data room access.", waited: waitedFor(days), days, to: `/app/data-room-requests?request=${request.id}`, action: "Decide data room access" });
    }
  }
  for (const request of input.outgoing) {
    if (effectiveState(request, now) !== "pending" || !request.developer_question_at || request.investor_reply_at) continue;
    const teaser = input.teasers.get(request.project_id);
    if (!teaser) continue;
    const days = workingDaysSince(request.developer_question_at, now);
    items.push({ id: `reply-${request.id}`, project: teaser.title, ask: "The developer asked a question about your request. Reply so the review can continue.", waited: waitedFor(days), days, to: `/app/projects/${teaser.ref}`, action: "Reply to the developer" });
  }
  return items.sort((a, b) => b.days - a.days);
}

export type GateCounts = { qualification: number; acceptance: number; dataRoom: number };

/** Counts at each gate over a set of access requests. Counts only: no rates and no comparison. */
export function gateCounts(requests: readonly AccessRequestRow[], now = new Date()): GateCounts {
  const states = requests.map((request) => effectiveState(request, now));
  return { qualification: requests.length, acceptance: states.filter(isGranted).length, dataRoom: states.filter((state) => state === "granted_full").length };
}
