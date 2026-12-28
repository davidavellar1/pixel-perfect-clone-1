import { asOfLine, eur, pct, type ConstructionRecord } from "@/data/investorGrade";
import type { ProjectDetail } from "@/lib/blankProject";
import { ProjectFieldValue } from "./ProjectFieldValue";
import { Absent, Dl, DlRow, RecordCard, Src } from "./record";

/** Technical tab: the construction package as labelled rows. Rows the developer left empty are omitted. */
const ConstructionPackageSection = ({ construction, project, asOf }: { construction: ConstructionRecord | null; project: ProjectDetail; asOf?: string | null }) => {
  const c = construction;
  const rows = [
    { label: "EPC contractor", value: c?.epc_contractor ? `${c.epc_contractor}${c.epc_named_in_dataroom ? " (contract named in the data room)" : ""}` : null },
    { label: "Contract type and value", value: c?.contract_type ? [c.contract_type, eur(c.contract_value)].filter(Boolean).join(", ") : null },
    { label: "Liquidated damages", value: c?.ld_rate ? [c.ld_rate, c.ld_cap_pct == null ? null : `cap ${pct(c.ld_cap_pct, 0)}`].filter(Boolean).join(", ") : null },
    { label: "Security", value: c?.security ?? null },
    { label: "Contingency", value: c?.contingency_amount ? `${eur(c.contingency_amount)}${c.contingency_pct == null ? "" : ` (${pct(c.contingency_pct, 1)})`}` : null },
    { label: "Schedule float", value: c?.schedule_float_months ? `${c.schedule_float_months} months` : null },
    { label: "Permits status", value: c?.permits_status ?? null },
    { label: "Interface risk", value: c?.interface_risk ?? null },
    { label: "Operations and maintenance", value: c?.om_contract ?? null },
  ].filter((row) => row.value != null);
  return <RecordCard title="Construction package">
    {!c || !rows.length ? <Absent><ProjectFieldValue fieldKey="construction_package.epc_contractor" stage={project.stage} askedFields={project.askedFields} /></Absent> :
      <Dl className="lg:grid-cols-2 lg:gap-x-[22px]">{rows.map((row) => <DlRow key={row.label} label={row.label}>{row.value}</DlRow>)}</Dl>}
    <Src><b>Developer-stated.</b> {asOfLine("Technical information", asOf)}.</Src>
  </RecordCard>;
};

export default ConstructionPackageSection;
