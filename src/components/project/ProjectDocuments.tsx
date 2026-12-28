import {GeneratedProjectDocuments} from "@/components/project/GeneratedProjectDocuments";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Absent, Grid2, Pill, RecordCard, Src } from "./record";
import type { Tables } from "@/integrations/supabase/types";

type DataRoomStatus = "none" | "pending" | "approved";

type DocumentRow = Tables<"document">;

function sizeLabel(bytes: number | null) {
  if (!bytes) return null;
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1000))} KB`;
}

function metaLine(doc: DocumentRow) {
  return [
    (doc.file_type || doc.name.split(".").pop() || "file").toUpperCase(),
    doc.page_count ? `${doc.page_count} pages` : null,
    sizeLabel(doc.size_bytes),
    doc.category,
    new Date(doc.created_at).toLocaleDateString(),
  ]
    .filter(Boolean)
    .join(" · ");
}

function DocumentRowItem({ doc, onDownload, busy, canDownload }: { doc: DocumentRow; onDownload: (doc: DocumentRow) => void; busy: boolean; canDownload: boolean }) {
  return (
    <div className="flex items-center gap-[11px] border-b border-border py-[11px] last:border-0">
      <div className="min-w-0 flex-1">
        <b className="block break-words text-[13px] font-semibold">{doc.name}</b>
        <span className="block text-[11.5px] text-muted-foreground">{metaLine(doc)}</span>
      </div>
      <Pill tone={doc.access_level === "gated" ? "ok" : "plain"}>{doc.access_level === "gated" ? "Data room" : "Open"}</Pill>
      {canDownload && <Button size="sm" variant="outline" disabled={busy} onClick={() => onDownload(doc)} aria-label={`Download ${doc.name}`}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Download"}
      </Button>}
    </div>
  );
}

/** Live documents for a listing. Reads only what the viewer is allowed to see. */
const ProjectDocuments = ({
  projectId,
  dataRoomStatus = "none",
}: {
  projectId: string;
  dataRoomStatus?: DataRoomStatus;
}) => {
  const [docs, setDocs] = useState<DocumentRow[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("document")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (!cancelled) setDocs(data ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const download = useCallback(
    async (doc: DocumentRow) => {
      setBusyId(doc.id);
      const { data, error } = await supabase.storage
        .from("project-documents")
        .createSignedUrl(doc.storage_path, 10, { download: doc.name });
      setBusyId(null);
      if (error || !data?.signedUrl) {
        toast.error("Download unavailable", { description: error?.message || "The developer has not released this file to you yet." });
        return;
      }
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    },
    [toast],
  );

  if (docs === null) {
    return <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading documents...</div>;
  }

  const approved = dataRoomStatus === "approved";
  const ordered = [...docs.filter((d) => d.access_level === "public"), ...docs.filter((d) => d.access_level === "gated")];

  return (
    <Grid2>
      <RecordCard title="Document index" pill={<Pill tone={approved ? "ok" : dataRoomStatus === "pending" ? "warn" : "plain"}>{approved ? "Data room open" : dataRoomStatus === "pending" ? "Data room request pending" : "Data room closed"}</Pill>} bodyClassName="pt-2">
        {ordered.length ? ordered.map((doc) => <DocumentRowItem key={doc.id} doc={doc} onDownload={download} busy={busyId === doc.id} canDownload={doc.access_level === "public" || approved} />) :
          <p className="py-[11px]"><Absent>The developer has not published any documents for this project yet.</Absent></p>}
        <Src>The index lists what exists. Open documents download now. Data room files open on a separate approval, {approved ? "which this developer has granted you" : dataRoomStatus === "pending" ? "which is with the developer; nothing is released until they decide" : "given only when the developer accepts your request in full"}.</Src>
      </RecordCard>
      <div className="grid content-start gap-4">
        <GeneratedProjectDocuments projectId={projectId} entitled />
        <RecordCard title="What we do not claim">
          <p className="text-[12.5px] text-muted-foreground">Figures are developer-stated. DHC Market does not verify them. Benchmarks and country values come from the DHC Market library, not from the developer.</p>
        </RecordCard>
      </div>
    </Grid2>
  );
};

export default ProjectDocuments;
