import type { ReactNode } from "react";
import { absenceCopy, resolveProjectField, type AbsenceReason } from "@/lib/projectAbsence";
import type { ProjectDetail } from "@/lib/blankProject";
import { Absent, type Read } from "./record";

export function ProjectFieldValue({ fieldKey, stage, value, askedFields, reason, expectedDate }: { fieldKey: string; stage: string; value?: string | number | null; askedFields?: readonly string[] | null; reason?: AbsenceReason; expectedDate?: string }) {
  const resolved = resolveProjectField(fieldKey, stage, value, askedFields, reason, expectedDate);
  return <span>{resolved.kind === "value" ? resolved.value : absenceCopy(resolved, stage)}</span>;
}

type Value = string | number | null | undefined;
/** One place that turns a recorded value into its text, or into the shared typed absence for that question. */
export function projectFields(project: ProjectDetail) {
  const stage = project.submission?.stage || project.stage;
  const field = (key: string, value: Value) => {
    const resolved = resolveProjectField(key, stage, value, project.askedFields);
    return resolved.kind === "value" ? { text: String(resolved.value), absent: false } : { text: absenceCopy(resolved, stage), absent: true };
  };
  const cell = (key: string, value: Value): ReactNode => { const f = field(key, value); return f.absent ? <Absent>{f.text}</Absent> : f.text; };
  const read = (label: string, key: string, value: Value): Read => { const f = field(key, value); return { label, value: f.text, absent: f.absent }; };
  return { stage, field, cell, read };
}
