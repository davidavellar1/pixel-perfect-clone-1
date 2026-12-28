import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type Record = { median_hours: number | null; declined_count: number; open_count: number };

/**
 * The developer's record on investor questions for this project, from question_response_record,
 * which returns a row only to the owner or an accepted investor. Counts only, no verdict.
 */
export default function ResponseRecord({ projectId, refreshKey = 0, className = "" }: { projectId: string; refreshKey?: number; className?: string }) {
  const [record, setRecord] = useState<Record | null>(null);
  useEffect(() => {
    let active = true;
    void supabase.rpc("question_response_record", { _project_id: projectId }).then((result) => { if (active) setRecord(result.data?.[0] ?? null); });
    return () => { active = false; };
  }, [projectId, refreshKey]);
  if (!record) return null;
  return <dl className={`flex flex-wrap gap-6 ${className}`}>
    {record.median_hours !== null && <div><dt className="text-xs text-muted-foreground">Median response time, all project questions</dt><dd>{record.median_hours.toFixed(1)} hours</dd></div>}
    <div><dt className="text-xs text-muted-foreground">Declined</dt><dd>{record.declined_count}</dd></div>
    <div><dt className="text-xs text-muted-foreground">Open now</dt><dd>{record.open_count}</dd></div>
  </dl>;
}
