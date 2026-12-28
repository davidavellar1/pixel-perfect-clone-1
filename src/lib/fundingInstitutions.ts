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

type Linked = { institution: Institution | null; country_codes: string[]; official_url?: string | null; source_urls?: string[] | null };
export type InstitutionRow = { institution: Institution; programmes: number; countries: string[] };

/** One row per institution that awards at least one of the given programmes, with its count. */
export function institutionRows(entries: readonly Linked[]): { rows: InstitutionRow[]; unlinked: number } {
  const byId = new Map<string, InstitutionRow>();
  let unlinked = 0;
  for (const entry of entries) {
    if (!entry.institution) {
      unlinked += 1;
      continue;
    }
    const row = byId.get(entry.institution.id) ?? { institution: entry.institution, programmes: 0, countries: [] };
    row.programmes += 1;
    for (const code of entry.country_codes) if (!row.countries.includes(code)) row.countries.push(code);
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
    sourcedAndLinked: entries.filter(hasSourceAndLink).length,
  };
}

/** A programme record carries both an official link and at least one recorded source. */
export const hasSourceAndLink = (entry: Linked) => Boolean(entry.official_url?.trim()) && (entry.source_urls ?? []).some((url) => url.trim());

/** Whole-number share of records with a source and an official link, or null when there are no records. */
export const sourcedShare = (sourced: number, total: number) => (total > 0 ? Math.floor((sourced / total) * 100) : null);

/** Badge code and scope name for the Country column. A body with no single country takes its scope from the countries its programmes cover. */
export function institutionCountry(row: Pick<InstitutionRow, "countries"> & { institution: Pick<Institution, "country_code" | "kind"> }): { code: string; name: string } {
  const { country_code: code, kind } = row.institution;
  if (code) return { code, name: COUNTRY_NAMES[code] ?? "" };
  const members = row.countries.filter((country) => EU27.includes(country)).length;
  const name = members === EU27.length ? "EU-wide" : members > 0 ? `${members} member ${members === 1 ? "state" : "states"}` : "";
  return { code: kind === "eu_body" ? "EU" : kind === "multilateral" ? "INT" : "", name };
}

/** The bare domain of a recorded website, for use as link text. Null when the value is not a URL. */
export function bareDomain(website: string | null | undefined): string | null {
  if (!website) return null;
  try { return new URL(website).hostname.replace(/^www\./, ""); } catch { return null; }
}
