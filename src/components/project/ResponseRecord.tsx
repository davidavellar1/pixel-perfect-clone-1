import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Reads } from "./record";

type Record = { median_hours: number | null; declined_count: number; open_count: number };

/**
 * The developer's record on investor questions for this project, from question_response_record,
 * which returns a row only to the owner or an accepted investor. Counts only, no verdict.
 */
export default function ResponseRecord({ projectId, refreshKey = 0 }: { projectId: string; refreshKey?: number }) {
  const [record, setRecord] = useState<Record | null>(null);
  useEffect(() => {
    let active = true;
    void supabase.rpc("question_response_record", { _project_id: projectId }).then((result) => { if (active) setRecord(result.data?.[0] ?? null); });
    return () => { active = false; };
  }, [projectId, refreshKey]);
  if (!record) return null;
  return <Reads items={[
    ...(record.median_hours !== null ? [{ label: "Median reply", value: `${record.median_hours.toFixed(1)} hours` }] : []),
    { label: "Declined", value: record.declined_count },
    { label: "Open now", value: record.open_count },
  ]} />;
}
