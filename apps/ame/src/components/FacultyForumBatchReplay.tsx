"use client";
import {useEffect,useRef,useState} from "react";
import {FACULTY_FORUM_ALL} from "../../app/lib/facultyForumAvatars";
import {PUBHEALTH_AVATARS} from "../../app/lib/pubhealthAvatars";
import {AME_RUBRIC,AME_RUBRIC_VERSION} from "../../app/lib/ameRubric";
import {assessmentParticipantName} from "../../app/lib/assessmentParticipantName";
import {parseImportedTranscript,type ImportedTurn} from "../lib/importedTranscript";
import {createReviewAttempt,generateVerifiedAssessment,type ReviewAttempt,type VerifiedReport} from "../lib/verifiedAssessment";
import {createVerifiedReportPdf} from "../lib/verifiedAssessmentPdf";
import {createReportZip,saveBatchFile} from "../lib/reportZip";
import {Button} from "./ui/Button";

const avatars=[...FACULTY_FORUM_ALL,...PUBHEALTH_AVATARS];
const maxFiles=50;
type JobStatus="ready"|"invalid"|"running"|"complete"|"partial"|"failed"|"stopped";
type Job={
  id:number; name:string; scenarioId:string; turns:ImportedTurn[]; status:JobStatus;
  detail:string; attempt?:ReviewAttempt; report?:VerifiedReport; pdf?:Blob; pdfName?:string;
};
function scenarioLabel(a:(typeof avatars)[number]){
  return a.name+" — "+(a.id.startsWith("faculty-forum-")?(a.id.endsWith("-voice-only")?"Faculty Forum VOI":"Faculty Forum Live Avatar"):"Original AME");
}
function ScenarioSelect({value,onChange,disabled,label}:{value:string;onChange:(v:string)=>void;disabled:boolean;label:string}){
  return <select aria-label={label} className="block border border-ame-line rounded p-2 w-full text-sm" value={value} disabled={disabled} onChange={e=>onChange(e.target.value)}>
    <option value="">Select original scenario and modality</option>
    {avatars.map(a=><option key={a.id} value={a.id}>{scenarioLabel(a)}</option>)}
  </select>;
}
function safeName(value:string){
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,65)||"transcript";
}
function pdfName(job:Job,report:VerifiedReport){
  const identity=report.participantName||assessmentParticipantName(job.turns,report.avatarName)||job.name.replace(/\.txt$/i,"");
  return "AME-"+safeName(identity)+"-"+report.scenarioId+"-"+job.id+"-verified-assessment.pdf";
}
const statusLabel:Record<JobStatus,string>={ready:"Ready",invalid:"Invalid",running:"Processing",complete:"Complete",partial:"Incomplete — retry",failed:"Failed — retry",stopped:"Stopped — retry"};
export function FacultyForumBatchReplay({initialScenario,onBack}:{initialScenario:string;onBack:()=>void}){
  const [jobs,setJobs]=useState<Job[]>([]);
  const [defaultScenario,setDefaultScenario]=useState(avatars.some(a=>a.id===initialScenario)?initialScenario:"");
  const [password,setPassword]=useState("");
  const [running,setRunning]=useState(false);
  const [reading,setReading]=useState(false);
  const [zipping,setZipping]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [stopping,setStopping]=useState(false);
  const controllerRef=useRef<AbortController|null>(null);
  const readingRef=useRef(false);
  const nextId=useRef(1);
  useEffect(()=>()=>controllerRef.current?.abort(),[]);
  useEffect(()=>{
    if(!running)return;
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue="";};
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[running]);
  const patch=(id:number,changes:Partial<Job>)=>setJobs(prev=>prev.map(j=>j.id===id?{...j,...changes}:j));
  const completed=jobs.filter(j=>j.status==="complete"&&j.pdf&&j.pdfName);
  const pending=jobs.filter(j=>j.status!=="invalid"&&j.status!=="complete");
  const invalid=jobs.filter(j=>j.status==="invalid").length;
  const locked=running||reading||zipping;

  async function addFiles(files:File[]){
    if(!files.length||controllerRef.current||readingRef.current)return;
    setError("");setNotice("");
    if(jobs.length+files.length>maxFiles){setError("A batch can contain up to "+maxFiles+" transcripts. Download or remove existing entries before adding more.");return;}
    readingRef.current=true;setReading(true);
    try{
      const added:Job[]=[];
      for(const file of files){
        const base:Job={id:nextId.current++,name:file.name,scenarioId:defaultScenario,turns:[],status:"ready",detail:""};
        try{
          if(!/\.txt$/i.test(file.name)||file.size>180000)throw Error("Select an exported TXT file within the assessment size limit.");
          base.turns=parseImportedTranscript(await file.text());
        }catch(e){base.status="invalid";base.detail=e instanceof Error?e.message:"Cannot read this transcript.";}
        added.push(base);
      }
      setJobs(prev=>[...prev,...added]);
    }finally{readingRef.current=false;setReading(false);}
  }

  function changeScenario(id:number,scenarioId:string){
    patch(id,{scenarioId,status:"ready",detail:"",attempt:undefined,report:undefined,pdf:undefined,pdfName:undefined});
  }

  async function run(){
    if(controllerRef.current||readingRef.current||!pending.length)return;
    setError("");setNotice("");
    if(pending.some(j=>!avatars.some(a=>a.id===j.scenarioId))){setError("Choose the original scenario and modality for every valid transcript before starting.");return;}
    if(!password){setError("Enter the Faculty Forum data export password.");return;}
    const controller=new AbortController();
    controllerRef.current=controller;setRunning(true);setStopping(false);
    let failures=0,successes=0;
    try{
      const authorization="Basic "+btoa(Array.from(new TextEncoder().encode("admin:"+password),b=>String.fromCharCode(b)).join(""));
      const authResponse=await fetch("/api/verified-assessment",{method:"POST",headers:{"Content-Type":"application/json",Authorization:authorization},body:JSON.stringify({action:"check-import-admin"}),signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)]),cache:"no-store"});
      if(!authResponse.ok)throw Error(authResponse.status===401?"Incorrect administrator password.":"Administrator authentication could not be completed.");
      setPassword("");
      for(const job of pending){
        if(controller.signal.aborted)break;
        let attempt=job.attempt;
        let report=job.report;
        // Long batches can outlive the signed assessment ticket. A stale attempt
        // must restart rather than mix receipts from different assessments.
        if(!attempt||attempt.rubricVersion!==AME_RUBRIC_VERSION||/expired|rubric has been updated/i.test(job.detail)){
          attempt={...createReviewAttempt(),scenarioId:job.scenarioId};
          report=undefined;
        }
        patch(job.id,{status:"running",attempt,report,detail:"Preparing assessment…"});
        try{
          if(!report?.complete){
            const result=await generateVerifiedAssessment(attempt,controller.signal,
              progress=>patch(job.id,{detail:progress.phase==="preparing"?"Preparing assessment…":progress.phase==="verifying"?"Finalizing verified results…":"Checking "+(AME_RUBRIC.find(c=>c.id===progress.categoryId)?.title||"rubric")+" ("+progress.completed+"/"+AME_RUBRIC.length+" verified)"}),
              ()=>patch(job.id,{attempt}),
              {transcript:job.turns,authorization,onCheckpoint:()=>patch(job.id,{attempt})});
            if(!result)throw Error("The assessor did not return a report.");
            report=result;
            patch(job.id,{report,attempt});
          }
          if(!report.complete){
            failures++;
            patch(job.id,{status:"partial",detail:"Only "+report.categories.filter(c=>c.result).length+"/"+report.categories.length+" categories verified. Retry missing criteria before producing the PDF."});
            continue;
          }
          patch(job.id,{detail:"Creating PDF…"});
          const pdf=await createVerifiedReportPdf(report);
          patch(job.id,{status:"complete",detail:"All nine categories verified.",report,pdf,pdfName:pdfName(job,report)});
          successes++;
        }catch(e){
          const message=e instanceof Error?e.message:"Unable to process transcript.";
          if(controller.signal.aborted){patch(job.id,{status:"stopped",detail:"Stopped. Retry to continue from verified categories.",attempt,report});break;}
          failures++;patch(job.id,{status:"failed",detail:message,attempt,report});
        }
      }
      setNotice(controller.signal.aborted?"Batch stopped. Completed PDFs are available to download.":successes+" PDF"+(successes===1?"":"s")+" generated"+(failures?"; "+failures+" transcript"+(failures===1?"":"s")+" need attention.":"."));
    }catch(e){
      if(!controller.signal.aborted)setError(e instanceof Error?e.message:"Could not start the batch.");
    }finally{
      controllerRef.current=null;setRunning(false);setStopping(false);
    }
  }
  async function zip(){
    if(!completed.length||zipping)return;
    setZipping(true);setError("");
    try{
      const archive=await createReportZip(completed.map(j=>({name:j.pdfName!,blob:j.pdf!})));
      saveBatchFile(archive,"AME-assessment-reports-"+new Date().toISOString().slice(0,10)+".zip");
    }catch(e){setError(e instanceof Error?e.message:"Could not create ZIP. Individual PDFs are still available.");}
    finally{setZipping(false);}
  }
  function diagnostics(job:Job){
    const d={source:"imported-transcript",fileName:job.name,scenarioId:job.scenarioId,status:job.status,reviewError:job.detail,turnCount:job.turns.length,verifiedCategories:Object.keys(job.attempt?.verified??{}),errors:job.attempt?.errors??{},attempts:job.attempt?.diagnostics??[],results:Object.values(job.attempt?.verified??{}).map(x=>x.item),report:job.report};
    saveBatchFile(new Blob([JSON.stringify(d,null,2)],{type:"application/json"}),"AME-"+safeName(job.name)+"-"+job.id+"-diagnostics.json");
  }
  return <section className="border border-ame-line rounded p-5 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ame-line pb-3">
      <h3 className="text-lg font-bold">Batch transcript assessment</h3>
      <Button disabled={locked} onClick={()=>{if(!jobs.length||window.confirm("Return to single replay and discard this batch? Download completed reports first."))onBack();}}>Single transcript</Button>
    </div>
    <p className="text-sm">Select up to {maxFiles} exported TXT transcripts, assign the original scenario and modality for each file, then enter the administrator password once and generate separate verified PDF reports. Assessments run one at a time and use LiveAvatar credits. Keep this tab open; the batch is held in memory, not saved across reloads.</p>
    <div className="grid gap-3 md:grid-cols-2">
      <label className="block text-sm font-bold">Default scenario for new files
        <ScenarioSelect label="Default scenario for new files" value={defaultScenario} onChange={setDefaultScenario} disabled={locked}/>
      </label>
      <label className="block text-sm font-bold">Upload transcripts (.txt)
        <input className="block mt-2 text-sm font-normal max-w-full" multiple accept=".txt,text/plain" type="file" disabled={locked||jobs.length>=maxFiles} onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value="";void addFiles(files);}}/>
      </label>
    </div>
    {!!jobs.length&&<>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p role="status"><strong>{completed.length} of {jobs.length} PDFs ready</strong>{invalid>0?" · "+invalid+" invalid file"+(invalid===1?"":"s"):""}</p>
        <button type="button" disabled={locked||!defaultScenario||!jobs.some(j=>j.status==="ready"&&!j.scenarioId)} className="underline disabled:opacity-40" onClick={()=>setJobs(prev=>prev.map(j=>j.status==="ready"&&!j.scenarioId?{...j,scenarioId:defaultScenario}:j))}>Apply default to unassigned files</button>
      </div>
      <div className="space-y-2">
        {jobs.map(job=><article key={job.id} className="border border-ame-line rounded p-3 grid gap-2 lg:grid-cols-3 lg:items-start">
          <div className="min-w-0"><p className="font-bold text-sm break-all">{job.name}</p><p className="text-xs text-ame-muted">{job.status==="invalid"?"Invalid transcript":job.turns.length+" turns"}{job.report?.participantName?" · "+job.report.participantName:""}</p></div>
          <div>{job.status!=="invalid"&&<ScenarioSelect label={"Original scenario for "+job.name} value={job.scenarioId} disabled={locked||job.status==="complete"} onChange={v=>changeScenario(job.id,v)}/>}</div>
          <div className="min-w-0 text-sm">
            <p className={"font-bold "+(["invalid","failed","partial"].includes(job.status)?"text-[#a33a32]":"")}>{statusLabel[job.status]}{job.attempt&&job.status!=="complete"?" · "+Object.keys(job.attempt.verified).length+"/"+AME_RUBRIC.length+" verified":""}</p>
            {job.detail&&<p className="text-xs mt-1 break-words">{job.detail}</p>}
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
              {!!job.pdf&&job.pdfName&&<button className="underline font-bold" type="button" onClick={()=>saveBatchFile(job.pdf!,job.pdfName!)}>Download PDF</button>}
              {!!job.attempt&&<button className="underline" type="button" onClick={()=>diagnostics(job)}>Diagnostics (JSON)</button>}
              <button type="button" disabled={locked} className="underline disabled:opacity-40" onClick={()=>{if(!job.attempt||window.confirm("Remove this transcript and its assessment results?"))setJobs(prev=>prev.filter(j=>j.id!==job.id));}}>Remove</button>
            </div>
          </div>
        </article>)}
      </div>
    </>}
    {reading&&<p role="status" className="text-sm">Reading transcripts…</p>}
    {!!pending.length&&!running&&<label className="block font-bold text-sm max-w-md">Faculty Forum data export password
      <input type="password" value={password} autoComplete="current-password" onChange={e=>setPassword(e.target.value)} className="block border border-ame-line rounded p-2 mt-1 w-full"/>
    </label>}
    {error&&<p role="alert" className="text-sm text-[#a33a32]">{error}</p>}
    {notice&&<p role="status" className="text-sm">{notice}</p>}
    <div className="flex flex-wrap items-center gap-3">
      <Button disabled={locked||!pending.length||!password||pending.some(j=>!j.scenarioId)} onClick={()=>void run()}>{running?"Generating PDF reports…":pending.some(j=>j.attempt)?"Generate remaining / retry "+pending.length:"Generate "+pending.length+" PDF report"+(pending.length===1?"":"s")}</Button>
      {running&&<Button disabled={stopping} onClick={()=>{setStopping(true);controllerRef.current?.abort();}}>{stopping?"Stopping…":"Stop batch"}</Button>}
      <Button disabled={!completed.length||zipping} onClick={()=>void zip()}>{zipping?"Creating ZIP…":"Download completed PDFs (ZIP) · "+completed.length}</Button>
    </div>
    <p className="text-xs text-ame-muted">Only fully verified reports are included in the ZIP. Retry incomplete or failed assessments without rerunning completed reports; if the verification ticket expires, that transcript needs a fresh assessment. Files, reports and diagnostics contain private educational data.</p>
  </section>;
}
