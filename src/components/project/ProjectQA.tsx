import ResponseRecord from "./ResponseRecord";
import { useCallback, useEffect, useState } from "react";
import { Absent, Grid2, Pill, RecordCard, Src } from "./record";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

type Question = Pick<
  Tables<"question">,
  "id" | "body" | "created_at" | "author_id" | "answer_body" | "answered_at" | "is_public" | "declined_at" | "decline_reason"
>;

const MAX_QUESTION = 1000;
const MAX_ANSWER = 3000;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

interface ProjectQAProps {
  projectId?: string;
  userId: string | null;
  isOwner: boolean;
}

/**
 * Investor questions on a listing.
 * Accepted investors and the developer share a private thread. No other investor can read it.
 */
const ProjectQA = ({ projectId, userId, isOwner }: ProjectQAProps) => {
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [recordKey, setRecordKey] = useState(0);

  const load = useCallback(async () => {
    if (!projectId) return;
    const { data, error } = await supabase
      .from("question")
      .select("id, body, created_at, author_id, answer_body, answered_at, is_public, declined_at, decline_reason")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });
    if (error) {
      console.error("Q&A query failed", error);
      setQuestions([]);
      return;
    }
    setQuestions(data ?? []);
    setRecordKey((key) => key + 1);
  }, [projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!projectId) return <RecordCard title="Your questions"><Absent>Q&A opens once this listing is live on the platform.</Absent></RecordCard>;

  const submit = async () => {
    const body = draft.trim();
    if (body.length < 5) {
      toast.error("Question too short", { description: "Please write at least a short sentence." });
      return;
    }
    if (!userId) return;
    setSending(true);
    const { error } = await supabase
      .from("question")
      .insert({ project_id: projectId, author_id: userId, body });
    setSending(false);
    if (error) {
      toast.error("Question not sent", { description: error.code === "42501"
            ? "Questions can be asked once the developer has accepted your access request."
            : "Something went wrong. Please try again." });
      return;
    }
    setDraft("");
    toast.success("Question sent", { description: "The developer has been notified. You'll get a notification when they answer." });
    void load();
  };

  const own = (q: Question) => q.author_id === userId;
  const mine = (questions ?? []).filter(own);
  const unanswered = (questions ?? []).filter((q) => !q.answer_body && !q.declined_at);
  const answered = (questions ?? []).filter((q) => q.answer_body || q.declined_at);

  const record = <RecordCard title="Response record">
    <ResponseRecord projectId={projectId} refreshKey={recordKey} />
    <Src><b>Computed</b> from platform activity across every investor on this project, not self-reported. A declined question stays in its thread with the reason given.</Src>
  </RecordCard>;
  const loading = <div className="grid gap-[11px]"><Skeleton className="h-20 w-full rounded-[10px]" /><Skeleton className="h-20 w-full rounded-[10px]" /></div>;

  if (isOwner) return (
    <Grid2>
      <RecordCard title={`Awaiting your answer${unanswered.length ? ` (${unanswered.length})` : ""}`} pill={<Pill>Private threads</Pill>}>
        {questions === null ? loading : <>
          {unanswered.length === 0 ? <Absent>No open questions. Investors with accepted access can ask here, and you will be notified.</Absent> :
            <div className="grid gap-[11px]">{unanswered.map((q) => <AnswerCard key={q.id} question={q} onAnswered={load} />)}</div>}
          {answered.length > 0 && <>
            <h3 className="mb-[9px] mt-4 font-display text-[13.5px] font-semibold">Answered or declined</h3>
            <div className="grid gap-[11px]">{answered.map((q) => <QuestionCard key={q.id} question={q} asker="Investor" />)}</div>
          </>}
        </>}
      </RecordCard>
      {record}
    </Grid2>
  );

  return (
    <Grid2>
      <RecordCard title="Your questions" pill={<Pill>Private to you and the developer</Pill>}>
        {questions === null ? loading : mine.length > 0 && <div className="grid gap-[11px]">{mine.map((q) => <QuestionCard key={q.id} question={q} asker="You" />)}</div>}
        <div className={mine.length ? "mt-3.5" : ""}>
          <Label htmlFor="qa-question" className="sr-only">Ask the developer a question</Label>
          <Textarea id="qa-question" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={MAX_QUESTION} aria-describedby="qa-question-help" placeholder="Ask the developer a question" className="min-h-[70px] resize-y rounded-[9px] bg-card text-[13px]" />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={submit} disabled={sending || !draft.trim()}>{sending ? "Sending..." : "Send question"}</Button>
            <span id="qa-question-help" className="text-[11px] text-muted-foreground">Visible only to this developer. Other investors cannot read this thread.</span>
            <span className="ml-auto text-[11px] tabular-nums text-muted-foreground">{draft.length}/{MAX_QUESTION}</span>
          </div>
        </div>
      </RecordCard>
      {record}
    </Grid2>
  );
};

const openDays = (iso: string) => Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 86400000));

const QuestionCard = ({ question: q, asker }: { question: Question; asker: string }) => (
  <div className="rounded-[10px] border border-border bg-card px-[13px] py-3">
    <div className="mb-1.5 flex flex-wrap items-center gap-[9px] text-[11.5px] text-muted-foreground">
      <span>{asker === "You" ? "Asked" : `${asker} asked`} {formatDate(q.created_at)}</span>
      {q.declined_at ? <Pill tone="warn">Declined</Pill> : q.answer_body ? <Pill tone="ok">Answered{q.answered_at ? ` ${formatDate(q.answered_at)}` : ""}</Pill> : <Pill tone="warn">Open {openDays(q.created_at)} days</Pill>}
    </div>
    <p className="whitespace-pre-line break-words text-[13px]">{q.body}</p>
    {q.declined_at && <div className="mt-[9px] border-t border-border pt-[9px] text-[13px] text-muted-foreground"><b className="font-semibold text-foreground">Declined:</b> {q.decline_reason}</div>}
    {q.answer_body && <div className="mt-[9px] whitespace-pre-line break-words border-t border-border pt-[9px] text-[13px] text-muted-foreground"><b className="font-semibold text-foreground">Developer:</b> {q.answer_body}</div>}
  </div>
);

const AnswerCard = ({
  question: q,
  onAnswered,
}: {
  question: Question;
  onAnswered: () => void;
}) => {
  const [answer, setAnswer] = useState("");
  const [declining, setDeclining] = useState(false);
  const [busy, setBusy] = useState(false);
  const fieldId = `qa-answer-${q.id}`;

  const send = async () => {
    if (answer.trim().length < 2) return;
    setBusy(true);
    const { error } = declining ? await supabase.rpc("decline_question",{_question_id:q.id,_reason:answer.trim()}) : await supabase.rpc("answer_question", {
      _question_id: q.id,
      _answer: answer.trim(),
      _publish: false,
    });
    setBusy(false);
    if (error) {
      toast.error("Answer not saved", { description: "Please try again." });
      return;
    }
    toast.success("Answer sent", { description: "The investor has been notified." });
    onAnswered();
  };

  return (
    <div className="rounded-[10px] border border-border bg-card px-[13px] py-3">
      <div className="mb-1.5 flex flex-wrap items-center gap-[9px] text-[11.5px] text-muted-foreground">
        <span>Investor asked {formatDate(q.created_at)}</span><Pill tone="warn">Open {openDays(q.created_at)} days</Pill>
      </div>
      <p className="whitespace-pre-line break-words text-[13px]">{q.body}</p>
      <Label htmlFor={fieldId} className="sr-only">Your answer</Label>
      <Textarea id={fieldId} value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={MAX_ANSWER} placeholder={declining ? "State the reason for declining" : "Write your answer"} className="mt-[9px] min-h-[70px] resize-y rounded-[9px] bg-card text-[13px]" />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <Button size="sm" variant="outline" onClick={() => setDeclining((v) => !v)}>{declining ? "Write an answer instead" : "Decline with a reason"}</Button>
        <Button size="sm" onClick={send} disabled={busy || answer.trim().length < 2}>{busy ? "Sending..." : declining ? "Record decline" : "Send answer"}</Button>
      </div>
    </div>
  );
};

export default ProjectQA;
