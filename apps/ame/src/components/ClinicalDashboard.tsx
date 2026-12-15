"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getContextAssessment } from "../../app/lib/pubhealthContexts";
import { AME_RUBRIC_VERSION } from "../../app/lib/ameRubric";
import { assessmentParticipantName } from "../../app/lib/assessmentParticipantName";
import { timingFor, elapsedLabel, timestampMs } from "../../app/lib/assessmentTiming";
import { groupAssessmentTurns,evidenceRangeLabel } from "../../app/lib/assessmentTranscript";
import { useChatHistory } from "../liveavatar/useChatHistory";
import {
  MessageSender,
  type LiveAvatarSessionMessage,
} from "../liveavatar/types";
import {
  generateVerifiedAssessment,
  createReviewAttempt,
  type ReviewProgress,
  type ReplayCheckpoint,
  type VerifiedCategory,
  type VerifiedReport,
} from "../lib/verifiedAssessment";
import { downloadVerifiedReport } from "../lib/verifiedAssessmentPdf";
import { Button } from "./ui/Button";

function transcriptText(messages: LiveAvatarSessionMessage[]) {
  return messages
    .map(
      (m) =>
        `${timestampMs(m.timestamp)===null?"":"["+new Date(timestampMs(m.timestamp)!).toISOString()+"] "}${m.sender === MessageSender.USER ? "You" : "Avatar"}: ${m.message}`,
    )
    .join("\n");
}

export function TranscriptPanel({
  messages,
  compact = false,
  scenarioId,
  live = false,
  reviewTrigger = 0,
  onReportReady,
  onSpokenRequested,
  imported,
}: {
  messages: LiveAvatarSessionMessage[];
  compact?: boolean;
  title: string;
  scenarioId: string;
  live?: boolean;
  reviewTrigger?: number;
  onReportReady?: (report: VerifiedReport) => void;
  onSpokenRequested?: () => void;
  imported?: {transcript:VerifiedReport["transcript"];authorization:string;checkpoint?:ReplayCheckpoint;saveCheckpoint?:(value:ReplayCheckpoint)=>void};
}) {
  const spec = getContextAssessment(scenarioId);
  const [report, setReport] = useState<VerifiedReport | null>(imported?.checkpoint?.report??null);
  const avatarName=spec?.avatarName??"Avatar";
  const participantLabel=report?.participantName||assessmentParticipantName(messages.map(m=>({role:m.sender===MessageSender.USER?"user":"avatar",text:m.message})),avatarName)||"Participant";
  const [items, setItems] = useState<Record<string, VerifiedCategory>>(()=>Object.fromEntries(Object.entries(imported?.checkpoint?.attempt.verified??{}).map(([id,value])=>[id,value.item])));
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<ReviewProgress>({
    phase: "preparing",
    categoryId: null,
    completed: 0,
    total: spec?.categories.length ?? 0,
  });
  const [elapsed, setElapsed] = useState(0);
  const [, setErrorVersion] = useState(0);
  const attempt = useRef(imported?.checkpoint?.attempt??{ ...createReviewAttempt(), scenarioId });
  const [error, setError] = useState(imported?.checkpoint?.error??"");
  const reportRef=useRef<VerifiedReport|null>(report);
  const errorRef=useRef(error);
  const abort = useRef<AbortController | null>(null);
  const messageTiming=timingFor(messages);
  const evidenceTurns=report?.transcript??attempt.current.transcript??[];
  const evidenceTiming=timingFor(evidenceTurns);
  const evidenceTime=(id:string,end?:string)=>{const a=elapsedLabel(evidenceTiming.offsets[evidenceTurns.findIndex(t=>t.id===id)]??null);const b=end?elapsedLabel(evidenceTiming.offsets[evidenceTurns.findIndex(t=>t.id===end)]??null):a;return a===b?a:a+"–"+b;};
  const displayedBlocks=groupAssessmentTurns(messages.map((m,i)=>({id:"T"+(i+1),role:m.sender===MessageSender.USER?"user" as const:"avatar" as const,text:m.message,timestamp:m.timestamp})));

  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listRef.current)
      listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (!busy) return;
    const started = Date.now();
    setElapsed(0);
    const interval = window.setInterval(
      () => setElapsed(Math.floor((Date.now() - started) / 1000)),
      1000,
    );
    return () => window.clearInterval(interval);
  }, [busy]);

  const begin = useCallback(async (categoryIds?:string[]) => {
    if (live || busy || !messages.length) return;
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true);
    if(attempt.current.rubricVersion!==AME_RUBRIC_VERSION){attempt.current={...createReviewAttempt(),scenarioId};setItems({});setReport(null);reportRef.current=null;categoryIds=undefined;}
    if(!imported){setReport(null);reportRef.current=null;}
    setError("");errorRef.current="";
    const checkpoint=()=>imported?.saveCheckpoint?.({attempt:attempt.current,report:reportRef.current,error:errorRef.current});
    checkpoint();
    setProgress({
      phase: "preparing",
      categoryId: null,
      completed: Object.keys(attempt.current.verified).length,
      total: spec?.categories.length ?? 0,
    });
    try {
      const result = await generateVerifiedAssessment(
        attempt.current,
        controller.signal,
        setProgress,
        (item) =>
          setItems((previous) => ({ ...previous, [item.categoryId]: item })),
        imported?{...imported,categoryIds,onCheckpoint:checkpoint}:undefined,
      );
      if (result) {
        setReport(result);reportRef.current=result;
        checkpoint();
        onReportReady?.(result);
      }
      setErrorVersion((v) => v + 1);
    } catch (e) {
      const message=e instanceof Error?e.message:"The LiveAvatar assessment could not be completed.";
      setError(message);errorRef.current=message;checkpoint();
    } finally {
      checkpoint();
      setBusy(false);
      abort.current = null;
      setErrorVersion((v) => v + 1);
    }
  }, [busy, live, messages, onReportReady, spec?.categories.length,imported,scenarioId]);

  // Review generation is manual. Ending a conversation must never trigger it.
  void reviewTrigger;

  const downloadDiagnostics=()=>{
    const data={source:"imported-transcript",scenarioId,generatedAt:new Date().toISOString(),turnCount:messages.length,verifiedCategories:Object.keys(attempt.current.verified),errors:attempt.current.errors,attempts:attempt.current.diagnostics??[],reviewError:error,results:Object.values(attempt.current.verified).map(x=>x.item),report};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
    const link=document.createElement("a");link.href=url;link.download="ame-assessment-diagnostics.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const downloadTranscript = () => {
    const blob = new Blob([transcriptText(messages)], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ame-feedback-conversation-${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <aside
      className={`w-full min-w-0 rounded-[4px] border border-ame-line bg-white flex flex-col ${compact ? "min-h-[470px]" : "min-h-[500px]"}`}
    >
      <header className="px-4 py-3 border-b border-ame-line bg-ame-soft">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-ame-ink">
            Conversation &amp; assessment
          </h3>
          <span className="text-[11px] text-ame-muted">
            {spec?.categories.length ?? 0} AME criteria · 1–3 points
          </span>
        </div>
        <p className="text-xs text-ame-muted mt-1">
          {imported ? "Imported conversation — diagnostic results are not added to participant data. Download diagnostics at any point, including during an assessment." : "The transcript and the scenario rubric remain available throughout the practice."}
        </p>
      </header>
      <section
        aria-label="Conversation transcript"
        className="border-b border-ame-line"
      >
        <div className="flex items-center justify-between gap-3 px-4 py-2">
          <h4 className="text-xs font-bold uppercase tracking-wide text-ame-charcoal">
            Transcript
          </h4>
          {messageTiming.spanMs!==null&&<span className="text-[10px] text-ame-muted">Recorded span {elapsedLabel(messageTiming.spanMs)}</span>}
          {!live&&!imported&&(<a className="text-xs underline text-ame-charcoal" href={"/faculty-forum/replay?scenario="+encodeURIComponent(scenarioId)}>Import transcript (admin)</a>)}
          <Button
            onClick={downloadTranscript}
            disabled={!messages.length}
            className="text-xs !px-2 !py-1"
          >
            Export
          </Button>
        </div>
        <div
          ref={listRef}
          className="h-[170px] overflow-y-auto bg-ame-soft px-3 py-2 space-y-2"
          aria-live="polite"
        >
          {messages.length === 0 ? (
            <p className="text-sm text-ame-muted py-4 text-center">
              Your conversation will appear here.
            </p>
          ) : (
            displayedBlocks.map((m) => (
              <div
                key={m.id}
                className={`text-xs p-2 rounded ${m.role === "user" ? "bg-ame-mist" : "bg-white border border-ame-line"}`}
              >
                <strong className="block text-ame-charcoal mb-1">
                  <span className="tabular-nums text-ame-muted mr-2">{(()=>{const a=elapsedLabel(messageTiming.offsets[Number(m.id.slice(1))-1]??null),b=elapsedLabel(messageTiming.offsets[Number(m.sourceTurnIds[m.sourceTurnIds.length-1]!.slice(1))-1]??null);return a===b?a:a+"–"+b;})()}</span>{m.role==="user"?participantLabel:avatarName}
                </strong>
                <p className="whitespace-pre-wrap text-ame-ink">{m.text}</p>
              </div>
            ))
          )}
        </div>
      </section>
      <section
        aria-label="Scenario assessment rubric"
        className="flex-1 min-h-0"
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-ame-line">
          <h4 className="text-xs font-bold uppercase tracking-wide text-ame-charcoal">
            Assessment categories
          </h4>
          <span className="text-xs text-ame-muted">
            {Object.keys(items).length ||
              report?.categories.filter((c) => c.result).length ||
              0}{" "}
            / {spec?.categories.length ?? 0} verified
          </span>
        </div>
        {imported&&<div className="px-4 py-2 border-b border-ame-line flex flex-wrap items-center gap-2"><Button onClick={downloadDiagnostics} disabled={!attempt.current.diagnostics?.length&&!error} className="text-xs !px-3">Download diagnostics (JSON)</Button><span className="text-xs text-ame-muted">Available during the assessment.</span></div>}
        {busy && (
          <div
            className="px-4 py-3 border-b border-ame-line bg-ame-soft"
            role="status"
            aria-live="polite"
          >
            <div className="flex items-center gap-3 text-sm font-semibold text-ame-charcoal">
              <svg
                className="w-5 h-5 shrink-0 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeOpacity=".2"
                />
                <path
                  d="M12 3a9 9 0 0 1 9 9"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
              <span>
                {progress.phase === "preparing"
                  ? "Preparing the transcript review"
                  : progress.phase === "verifying"
                    ? "Preparing the assessment report"
                    : `Analyzing: ${spec?.categories.find((c) => c.id === progress.categoryId)?.title ?? progress.categoryId ?? "Transcript evidence"}`}
              </span>
            </div>
            <div
              className="mt-2 w-full h-2 bg-white border border-ame-line rounded-full overflow-hidden"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={progress.total || 1}
              aria-valuenow={progress.completed}
              aria-label="Categories verified"
            >
              <div
                className="h-full bg-ame-charcoal transition-all duration-300"
                style={{
                  width: `${progress.total ? Math.round((100 * progress.completed) / progress.total) : 0}%`,
                }}
              />
            </div>
            <div className="mt-2 flex justify-between text-xs text-ame-muted">
              <span>
                {progress.completed} of {progress.total} categories verified
              </span>
              <span>
                Elapsed {String(Math.floor(elapsed / 60)).padStart(2, "0")}:
                {String(elapsed % 60).padStart(2, "0")}
              </span>
            </div>
          </div>
        )}
        {error && (
          <p className="px-4 py-2 text-xs text-[#a33a32]" role="alert">
            {error}
          </p>
        )}
        <div className="divide-y divide-ame-line">
          {spec?.categories.map((category, i) => {
            const finding =
              report?.categories.find((c) => c.id === category.id)?.result ??
              items[category.id];
            return (
              <article key={category.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-2">
                  <h5 className="text-sm font-bold text-ame-ink">
                    {i + 1}. {category.title}
                  </h5>
                  <span className="text-[10px] font-bold uppercase text-ame-muted text-right shrink-0">
                    {finding
                      ? `${finding.score}/3${finding.status==="insufficient_evidence"?" — provisional":""}`
                      : attempt.current.errors[category.id]
                        ? "Review error"
                        : busy
                          ? "Pending"
                          : "Not reviewed"}
                  </span>
                </div>
                {(!finding||report?.rubricVersion===AME_RUBRIC_VERSION||attempt.current.rubricVersion===AME_RUBRIC_VERSION)&&<details className="text-xs mt-2 text-ame-muted" open={!finding}><summary className="cursor-pointer font-semibold">{finding?"Original rating anchor: "+category.ratingAnchors[finding.score]:"Original rating anchors"}</summary>{([1,2,3] as const).map(score=><p key={score} className={"mt-1 "+(finding?.score===score?"font-bold text-ame-ink":"")}>{score} — {category.ratingAnchors[score]}</p>)}</details>}
                {!finding ? (
                  <div>
                    <p className="text-xs text-ame-muted mt-1">
                      1 — Not Done · 2 — Attempted but room for improvement · 3 — Successfully done
                    </p>
                    {attempt.current.errors[category.id] && (
                      <p className="text-xs text-[#a33a32] mt-1">
                        Assessment error: {attempt.current.errors[category.id]}
                      </p>
                    )}
                    {imported&&!busy&&(<Button onClick={()=>void begin([category.id])} className="text-xs !px-2 !py-1 mt-2">{attempt.current.errors[category.id]?"Retry this category":"Assess this category"}</Button>)}
                  </div>
                ) : (
                  <div className="mt-2 space-y-2 text-xs text-ame-ink">
                    <p>
                      <strong>Strength:</strong> {finding.strength}
                    </p>
                    {finding.evidence.map((e, j) => (
                      <blockquote
                        key={`${e.turnId}-${j}`}
                        className="border-l-[3px] border-ame-gold bg-ame-soft px-3 py-2"
                      >
                        “{e.quote}”
                        <span className="block text-ame-muted mt-1">{e.role==="avatar"?avatarName:participantLabel} · {evidenceRangeLabel(e.turnId,e.endTurnId)} · {evidenceTime(e.turnId,e.endTurnId)}</span>
                      </blockquote>
                    ))}
                    <p>
                      <strong>Improvement:</strong> {finding.improvement}
                    </p>
                    {(finding.improvementEvidence ?? []).map((e, j) => (
                      <blockquote key={`gap-${e.turnId}-${j}`} className="border-l-[3px] border-[#a36a31] bg-ame-soft px-3 py-2">
                        <span className="block font-semibold text-ame-muted mb-1">{e.role === "avatar" ? "Missed opportunity context" : "Evidence for improvement"}{" — "+(e.role==="avatar"?avatarName:participantLabel)} · {evidenceRangeLabel(e.turnId,e.endTurnId)} · {evidenceTime(e.turnId,e.endTurnId)}</span>
                        “{e.quote}”
                      </blockquote>
                    ))}
                    {finding.score < 3 && !finding.improvementEvidence?.length && (
                      <p className="text-ame-muted">No verified improvement excerpt was supplied. See the explanation above and the full transcript.</p>
                    )}
                    <p>
                      <strong>Next step:</strong> {finding.nextStep}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
      {imported&&!!attempt.current.diagnostics?.length&&(<section className="px-4 py-3 border-t border-ame-line"><h4 className="text-sm font-bold mb-2">Assessment diagnostic history</h4><div className="max-h-72 overflow-y-auto space-y-1 text-xs">{attempt.current.diagnostics.map((d,i)=><div key={i} className={d.outcome==="error"?"text-[#a33a32]":"text-ame-ink"}><p>{spec?.categories.find(c=>c.id===d.categoryId)?.title??d.categoryId} — attempt {d.attempt}, {(d.elapsedMs/1000).toFixed(1)}s: {d.outcome==="verified"?"Verified":d.error}</p>{d.rejectedOutput&&<details className="mt-1 mb-2"><summary className="cursor-pointer underline">View rejected assessor response (private)</summary><pre className="whitespace-pre-wrap break-all bg-ame-soft p-2 text-ame-ink">{d.rejectedOutput}</pre></details>}</div>)}</div></section>)}
      <footer className="px-4 py-3 flex flex-wrap gap-2 border-t border-ame-line bg-ame-soft">
        {imported&&<Button onClick={downloadDiagnostics} disabled={!attempt.current.diagnostics?.length&&!error} className="text-xs !px-3">Download diagnostics (JSON)</Button>} {imported&&<p className="text-xs text-ame-muted w-full">Diagnostics may contain rejected model output and transcript excerpts. Handle as confidential educational data.</p>}
        {!live &&
          messages.length > 0 &&
          !busy &&
          (!report || !report.complete) && (
            <Button onClick={() => void begin()} className="text-xs !px-3">
              {Object.keys(attempt.current.verified).length
                ? "Review Unfinished Categories"
                : "Generate Assessment"}
            </Button>
          )}
        {busy && (
          <Button
            onClick={() => abort.current?.abort()}
            className="text-xs !px-3"
          >
            Cancel review
          </Button>
        )}
        {report && (
          <p className="w-full text-sm font-bold text-ame-ink">
            {report.complete
              ? `AME total: ${report.totalScore}/27 — ${report.performanceBand}`
              : "Partial AME assessment — no overall score"}
          </p>
        )}
        {report && (
          <Button
            onClick={() => void downloadVerifiedReport(report)}
            className="text-xs !px-3"
          >
            Download AME PDF
          </Button>
        )}
        {report && onSpokenRequested && (
          <Button onClick={onSpokenRequested} className="text-xs !px-3">
            Hear Spoken Feedback
          </Button>
        )}
        {live && (
          <p className="text-xs text-ame-muted">
            Select <strong>End Conversation</strong> beneath the avatar when
            finished.
          </p>
        )}
        {report && !report.complete && (
          <p className="text-xs text-[#a33a32]">
            Review incomplete —{" "}
            {report.categories.filter((c) => c.result).length} of{" "}
            {report.categories.length} categories verified. Select Review
            Unfinished Categories to try only unresolved items. Missing
            categories reflect a technical assessment problem, not participant
            performance.
          </p>
        )}
      </footer>
    </aside>
  );
}

export function ClinicalDashboard({
  compact = false,
  title = "Conversation",
  scenarioId = "",
  onMessagesChange,
}: {
  compact?: boolean;
  title?: string;
  scenarioId?: string;
  onMessagesChange?: (messages: LiveAvatarSessionMessage[]) => void;
}) {
  const messages = useChatHistory();
  useEffect(() => {
    onMessagesChange?.(messages);
  }, [messages, onMessagesChange]);
  return (
    <TranscriptPanel
      messages={messages}
      compact={compact}
      title={title}
      scenarioId={scenarioId}
      live
    />
  );
}
