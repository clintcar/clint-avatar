"use client";
import {useEffect,useRef,useState} from "react";
import type {ReplayCheckpoint} from "../lib/verifiedAssessment";
import {FACULTY_FORUM_ALL} from "../../app/lib/facultyForumAvatars";
import {PUBHEALTH_AVATARS} from "../../app/lib/pubhealthAvatars";
const ALL_REPLAY_AVATARS=[...FACULTY_FORUM_ALL,...PUBHEALTH_AVATARS];
import {TranscriptPanel} from "./ClinicalDashboard";
import {MessageSender} from "../liveavatar/types";
import {parseImportedTranscript,type ImportedTurn} from "../lib/importedTranscript";
import {Button} from "./ui/Button";
import {FacultyForumBatchReplay} from "./FacultyForumBatchReplay";
const STORAGE_KEY="ame-faculty-forum-replay-checkpoint-v1";
type Draft={version:1;runId:string;scenarioId:string;raw:string;turns:ImportedTurn[];checkpoint?:ReplayCheckpoint;savedAt:string};
type Loaded=Draft&{authorization:string};
function readDraft():Draft|null{
  try{
    const raw=sessionStorage.getItem(STORAGE_KEY);if(!raw)return null;
    const d=JSON.parse(raw) as Draft;
    if(d.version!==1||typeof d.runId!=="string"||typeof d.raw!=="string"||!ALL_REPLAY_AVATARS.some(a=>a.id===d.scenarioId)||!Array.isArray(d.turns))return null;
    const parsed=parseImportedTranscript(d.raw);
    if(JSON.stringify(parsed)!==JSON.stringify(d.turns))return null;
    return d;
  }catch{return null;}
}
export function FacultyForumReplay({initialScenario}:{initialScenario:string}){
  const [batch,setBatch]=useState(false);
  const [scenario,setScenario]=useState(ALL_REPLAY_AVATARS.some(a=>a.id===initialScenario)?initialScenario:"");
  const [password,setPassword]=useState("");
  const [loading,setLoading]=useState(false);
  const [raw,setRaw]=useState("");
  const [error,setError]=useState("");
  const [loaded,setLoaded]=useState<Loaded|null>(null);
  const [remember,setRemember]=useState(true);
  const [restored,setRestored]=useState<Draft|null>(null);
  const [storageMessage,setStorageMessage]=useState("");
  const activeRun=useRef<string|null>(null);
  const rememberRef=useRef(true);
  useEffect(()=>{
    const d=readDraft();
    if(d){setRestored(d);setScenario(d.scenarioId);setRaw(d.raw);}
  },[]);
  function clearDraft(){
    activeRun.current=null;
    try{sessionStorage.removeItem(STORAGE_KEY);setStorageMessage("");}
    catch{setStorageMessage("Could not clear browser checkpoint. Close this tab on a shared device.");}
    setRestored(null);
  }
  function store(d:Draft){
    if(activeRun.current!==d.runId||!rememberRef.current)return;
    try{
      // Never serialize authorization, the password, or the LiveAvatar SDK token.
      const {version,runId,scenarioId,raw,turns,checkpoint,savedAt}=d;
      sessionStorage.setItem(STORAGE_KEY,JSON.stringify({version,runId,scenarioId,raw,turns,checkpoint,savedAt}));
      setStorageMessage("Replay checkpoint saved in this browser tab.");
    }catch{setStorageMessage("Browser checkpoint could not be saved. Download diagnostics before leaving.");}
  }
  async function loadFile(file:File|undefined){
    if(!file)return;
    setError("");
    try{if(!/\.txt$/i.test(file.name)||file.size>180000)throw Error("Select an exported TXT transcript within the assessment size limit.");setRaw(await file.text());}
    catch(e){setError(e instanceof Error?e.message:"Cannot read transcript.");}
  }
  async function prepare(){
    if(loading)return;
    setLoading(true);setError("");
    try{
      if(!scenario)throw Error("Select the original scenario and modality.");
      if(!password)throw Error("Enter the Faculty Forum data export password.");
      const turns=parseImportedTranscript(raw);
      const authorization="Basic "+btoa(Array.from(new TextEncoder().encode("admin:"+password),b=>String.fromCharCode(b)).join(""));
      const authResponse=await fetch("/api/verified-assessment",{method:"POST",headers:{"Content-Type":"application/json",Authorization:authorization},body:JSON.stringify({action:"check-import-admin"}),signal:AbortSignal.timeout(10000),cache:"no-store"});
      if(!authResponse.ok)throw Error(authResponse.status===401?"Incorrect administrator password.":"Administrator authentication could not be completed.");
      const same=restored&&restored.scenarioId===scenario&&restored.raw===raw;
      const draft:Draft=same?restored:{version:1,runId:crypto.randomUUID(),scenarioId:scenario,raw,turns,savedAt:new Date().toISOString()};
      activeRun.current=draft.runId;
      setLoaded({...draft,authorization});setPassword("");setRestored(null);
      if(remember)store(draft);else{try{sessionStorage.removeItem(STORAGE_KEY);}catch{}}

    }catch(e){setError(e instanceof Error?e.message:"Cannot import transcript.");}
    finally{setLoading(false);}
  }
  return <div className="ame-shell py-9">
    <h2 className="text-[29px] font-bold mb-3">Import transcript — assessment testing</h2>
    <p className="mb-3 text-sm">Replay an exported conversation against the original AME Feedback Delivery rubric, for Faculty Forum or original AME scenarios. The existing assessment engine and quote verification are used; no new roleplay or participant record is created. The silent assessor still uses LiveAvatar credits.</p>
    <p className="mb-5 text-sm">Authorized administrator use only. Imported transcripts are sent to the assessment service when you run an assessment. Do not upload confidential patient information. Diagnostic results are not added to Excel or the private session archive.</p>
    {batch?<FacultyForumBatchReplay initialScenario={scenario} onBack={()=>setBatch(false)}/>:!loaded?<div className="max-w-3xl border border-ame-line rounded p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ame-line pb-3"><h3 className="font-bold">Single transcript</h3><Button disabled={loading} onClick={()=>{setPassword("");setBatch(true);}}>Batch upload multiple transcripts</Button></div>
      {restored&&<div className="border border-ame-line bg-ame-soft p-3 rounded text-sm"><strong>Previous replay recovered.</strong> Saved {new Date(restored.savedAt).toLocaleString()}. {Object.keys(restored.checkpoint?.attempt.verified??{}).length} categories verified. Enter your password and load the unchanged transcript to resume. <button type="button" className="underline ml-2" onClick={()=>{clearDraft();setRaw("");}}>Discard saved replay</button></div>}
      <label className="block font-bold text-sm">Original scenario and modality
        <select className="block border border-ame-line rounded p-2 w-full mt-1" value={scenario} onChange={e=>setScenario(e.target.value)}>
          <option value="">Select scenario</option>{ALL_REPLAY_AVATARS.map(a=><option key={a.id} value={a.id}>{a.name} — {a.id.startsWith("faculty-forum-")?(a.id.endsWith("-voice-only")?"Faculty Forum VOI":"Faculty Forum Live Avatar"):"Original AME"}</option>)}
        </select>
      </label>
      <label className="block font-bold text-sm">Import exported transcript (.txt)
        <input type="file" accept=".txt,text/plain" className="block mt-1 text-sm" onChange={e=>void loadFile(e.target.files?.[0])}/>
      </label>
      <label className="block font-bold text-sm">Or paste transcript (You: / Avatar: speaker labels)
        <textarea rows={10} className="block border border-ame-line rounded w-full p-2 mt-1 font-normal" value={raw} onChange={e=>setRaw(e.target.value)} placeholder={"You: Hello, I'd like to talk about your feedback.\nAvatar: Sure, what would you like to discuss?"}/>
      </label>
      <label className="block font-bold text-sm">Faculty Forum data export password
        <input type="password" autoComplete="current-password" className="block border border-ame-line rounded p-2 mt-1 w-full" value={password} onChange={e=>setPassword(e.target.value)}/>
      </label>
      {error&&<p role="alert" className="text-sm text-[#a33a32]">{error}</p>}
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={remember} onChange={e=>{setRemember(e.target.checked);rememberRef.current=e.target.checked;if(!e.target.checked){try{sessionStorage.removeItem(STORAGE_KEY);}catch{}}}}/><span>Keep this replay and diagnostic results in this browser tab across reloads. No password is saved. Disable on shared devices; close the tab or discard the replay when finished.</span></label>
      <Button disabled={loading} onClick={()=>void prepare()}>{loading?"Checking administrator access…":restored&&restored.raw===raw&&restored.scenarioId===scenario?"Resume saved assessment":"Load transcript for assessment"}</Button>
    </div>:<>
      <div className="border border-ame-line rounded p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm"><strong>{ALL_REPLAY_AVATARS.find(a=>a.id===loaded.scenarioId)?.name}</strong> · {loaded.turns.length} turns loaded. {loaded.turns.some(t=>t.timestamp===0)?"Some or all timing information is missing.":"ISO timestamps preserve their original time zone; legacy local timestamps use this browser's time zone."}</p>
        <Button onClick={()=>{if(window.confirm("Discard this replay and its saved diagnostic results? Download diagnostics first if needed.")){clearDraft();setLoaded(null);setRaw("");setError("");}}}>Start a new replay</Button>
      </div>
      {storageMessage&&<p role="status" className="mb-3 text-xs text-ame-muted">{storageMessage}</p>}
      <TranscriptPanel key={loaded.runId} title="Imported conversation" scenarioId={loaded.scenarioId} imported={{transcript:loaded.turns,authorization:loaded.authorization,checkpoint:loaded.checkpoint,saveCheckpoint:checkpoint=>store({...loaded,checkpoint,savedAt:new Date().toISOString()})}} messages={loaded.turns.map(t=>({id:t.id,message:t.text,timestamp:t.timestamp,sender:t.role==="user"?MessageSender.USER:MessageSender.AVATAR}))}/>
    </>}
    <p className="mt-5 text-sm"><a href="/faculty-forum/data" className="underline">Return to private data export</a></p>
  </div>
}
