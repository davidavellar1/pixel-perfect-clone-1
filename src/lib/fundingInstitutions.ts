import { COUNTRY_NAMES, EU27, type Institution } from "./funding";

type Kind = Institution["kind"];
/** Display groups in their fixed order. EU bodies and multilateral bodies share the first group. */
export const INSTITUTION_GROUPS: { key: string; label: string; kinds: Kind[] }[] = [
  { key: "eu_multilateral", label: "EU and multilateral", kinds: ["eu_body", "multilateral"] },
  { key: "promotional_bank", label: "Promotional banks", kinds: ["promotional_bank"] },
  { key: "national_fund", label: "National funds", kinds: ["national_fund"] },
  { key: "ministry", label: "Ministries", kinds: ["ministry"] },
  { key: "regional_body", label: "Regional bodies", kinds: ["regional_body"] },
];

type Linked = { institution: Institution | null; country_codes: string[] };
export type InstitutionRow = { institution: Institution; programmes: number };

/** One row per institution that awards at least one of the given programmes, with its count. */
export function institutionRows(entries: readonly Linked[]): { rows: InstitutionRow[]; unlinked: number } {
  const byId = new Map<string, InstitutionRow>();
  let unlinked = 0;
  for (const entry of entries) {
    if (!entry.institution) {
      unlinked += 1;
      continue;
    }
    const row = byId.get(entry.institution.id) ?? { institution: entry.institution, programmes: 0 };
    row.programmes += 1;
    byId.set(entry.institution.id, row);
  }
  const rows = [...byId.values()].sort(
    (a, b) =>
      institutionScope(a.institution).localeCompare(institutionScope(b.institution)) ||
      a.institution.name.localeCompare(b.institution.name),
  );
  return { rows, unlinked };
}

/** Groups with their rows, in the fixed order; a group with no rows is left out. */
export function groupInstitutions(rows: readonly InstitutionRow[]) {
  return INSTITUTION_GROUPS.map((group) => ({
    ...group,
    rows: rows.filter((row) => group.kinds.includes(row.institution.kind)),
  })).filter((group) => group.rows.length > 0);
}

/** Country code and name, or the scope word for a body with no single country. */
export function institutionScope(institution: Pick<Institution, "country_code" | "kind">): string {
  if (institution.country_code)
    return `${institution.country_code} ${COUNTRY_NAMES[institution.country_code] ?? ""}`.trim();
  if (institution.kind === "eu_body") return "EU-wide";
  if (institution.kind === "multilateral") return "Multilateral";
  return "";
}

/** The four counts above the table, all taken from the rows and programmes shown. */
export function institutionSummary(entries: readonly Linked[], rows: readonly InstitutionRow[]) {
  return {
    institutions: rows.length,
    memberStates: new Set(entries.flatMap((e) => e.country_codes).filter((code) => EU27.includes(code))).size,
    programmes: entries.length,
    withWebsite: rows.filter((row) => row.institution.website).length,
  };
}
