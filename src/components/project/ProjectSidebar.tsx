import { Link } from "@/lib/router-compat";
import { ProjectDetail } from "@/lib/blankProject";
import { Absent, Dl, DlRow, RecordCard, Src } from "./record";

/** Developer profile and advisors, as cards in the Summary side column. Identity shows only after acceptance. */
const ProjectSidebar = ({ project, isOwner = false, granted = false }: { project: ProjectDetail; isOwner?: boolean; granted?: boolean }) => {
  const rows = [
    { label: "HQ", value: project.developer.hq },
    { label: "Founded", value: project.developer.founded },
    { label: "DHC projects", value: project.developer.dhcProjects },
    { label: "Total capacity", value: project.developer.totalCapacity },
  ].filter((row) => row.value);
  return <>
    <RecordCard title="Project developer" bodyClassName="pt-3">
      {granted || isOwner ? <>
        <p className="text-[13px] font-semibold">{project.developer.name}</p>
        {rows.length ? <Dl className="mt-1">{rows.map((row) => <DlRow key={row.label} label={row.label}>{row.value}</DlRow>)}</Dl> : <p className="mt-1"><Absent>The developer has not published a company profile yet.</Absent></p>}
      </> : <Absent>Opens when the developer accepts your request.</Absent>}
    </RecordCard>
    {project.advisors && project.advisors.length > 0 && <RecordCard title="Advisors on this project" bodyClassName="pt-3">
      <Dl>{project.advisors.map((advisor) => <DlRow key={advisor.name} label={advisor.role}>{advisor.name}</DlRow>)}</Dl>
      {isOwner && <Src><Link to="/app/ecosystem" className="font-semibold text-primary underline">Find advisors for your project</Link></Src>}
    </RecordCard>}
  </>;
};

export default ProjectSidebar;
