import { Fragment, useMemo } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { FundingEntry, Institution } from "@/lib/funding";
import { groupInstitutions, institutionRows, institutionScope, institutionSummary } from "@/lib/fundingInstitutions";

/** Institutions that award the live programmes of the catalogue, grouped by kind. */
const FundingInstitutions = ({ entries, onSelect }: { entries: FundingEntry[]; onSelect: (institution: Institution) => void }) => {
  const { groups, summary } = useMemo(() => {
    const { rows } = institutionRows(entries);
    return { groups: groupInstitutions(rows), summary: institutionSummary(entries, rows) };
  }, [entries]);
  const counts: [string, number][] = [
    ["Institutions in the library", summary.institutions],
    ["Member states covered", summary.memberStates],
    ["Programmes recorded", summary.programmes],
    ["Institutions with a website recorded", summary.withWebsite],
  ];
  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {counts.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-border bg-card p-4">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-display text-2xl font-semibold text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Country</TableHead>
              <TableHead>Institution</TableHead>
              <TableHead>What it does</TableHead>
              <TableHead>Programmes</TableHead>
              <TableHead>Official page</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.map((group) => (
              <Fragment key={group.key}>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead colSpan={5} scope="colgroup" className="h-10 font-semibold text-foreground">
                    {group.label}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      {group.rows.length} {group.rows.length === 1 ? "institution" : "institutions"}
                    </span>
                  </TableHead>
                </TableRow>
                {group.rows.map(({ institution, programmes }) => (
                  <TableRow key={institution.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{institutionScope(institution)}</TableCell>
                    <TableCell className="font-medium text-foreground">{institution.name}</TableCell>
                    <TableCell className="text-muted-foreground">{institution.description}</TableCell>
                    <TableCell>
                      <Button
                        variant="link"
                        className="h-auto p-0"
                        aria-label={`Show ${programmes} ${programmes === 1 ? "programme" : "programmes"} of ${institution.name}`}
                        onClick={() => onSelect(institution)}
                      >
                        {programmes}
                      </Button>
                    </TableCell>
                    <TableCell>
                      {institution.website && (
                        <a
                          href={institution.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm font-medium text-primary underline"
                        >
                          {institution.short_name ?? "Official page"}
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs leading-5 text-muted-foreground">
        An institution appears only where the catalogue holds a programme awarded by it. A missing
        official page means we have not recorded one, not that none exists.
      </p>
    </div>
  );
};

export default FundingInstitutions;
