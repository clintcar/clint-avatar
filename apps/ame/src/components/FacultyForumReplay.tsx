"use client";
import {useState} from "react";
import {FACULTY_FORUM_ALL} from "../../app/lib/facultyForumAvatars";
import {TranscriptPanel} from "./ClinicalDashboard";
import {MessageSender} from "../liveavatar/types";
import {parseImportedTranscript,type ImportedTurn} from "../lib/importedTranscript";
import {Button} from "./ui/Button";
export function FacultyForumReplay({initialScenario}:{initialScenario:string}){
  const [scenario,setScenario]=useState(FACULTY_FORUM_ALL.some(a=>a.id===initialScenario)?initialScenario:"");
  const [password,setPassword]=useState("");
  const [raw,setRaw]=useState("");
  const [error,setError]=useState("");
  const [loaded,setLoaded]=useState<{scenarioId:string;turns:ImportedTurn[];authorization:string}|null>(null);
  async function loadFile(file:File|undefined){
    if(!file)return;
    setError("");
    try{if(!/\.txt$/i.test(file.name)||file.size>180000)throw Error("Select an exported TXT transcript within the assessment size limit.");setRaw(await file.text());}
    catch(e){setError(e instanceof Error?e.message:"Cannot read transcript.");}
  }
  function prepare(){
    setError("");
    try{
      if(!scenario)throw Error("Select the original scenario and modality.");
      if(!password)throw Error("Enter the Faculty Forum data export password.");
      const turns=parseImportedTranscript(raw);
      const authorization="Basic "+btoa(Array.from(new TextEncoder().encode("admin:"+password),b=>String.fromCharCode(b)).join(""));
      setLoaded({scenarioId:scenario,turns,authorization});setPassword("");
    }catch(e){setError(e instanceof Error?e.message:"Cannot import transcript.");}
  }
  return <div className="ame-shell py-9">
    <h2 className="text-[29px] font-bold mb-3">Import transcript — assessment testing</h2>
    <p className="mb-3 text-sm">Replay an exported conversation against the original Faculty Forum rubric. The existing assessment engine and quote verification are used; no new roleplay or participant record is created. The silent assessor still uses LiveAvatar credits.</p>
    <p className="mb-5 text-sm">Authorized administrator use only. Imported transcripts are sent to the assessment service when you run an assessment. Do not upload confidential patient information. Diagnostic results are not added to Excel or the private session archive.</p>
    {!loaded?<div className="max-w-3xl border border-ame-line rounded p-5 space-y-4">
      <label className="block font-bold text-sm">Original scenario and modality
        <select className="block border border-ame-line rounded p-2 w-full mt-1" value={scenario} onChange={e=>setScenario(e.target.value)}>
          <option value="">Select scenario</option>{FACULTY_FORUM_ALL.map(a=><option key={a.id} value={a.id}>{a.name} — {a.id.endsWith("-voice-only")?"VOI":"Live Avatar"}</option>)}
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
      <Button onClick={prepare}>Load transcript for assessment</Button>
    </div>:<>
      <div className="border border-ame-line rounded p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm"><strong>{FACULTY_FORUM_ALL.find(a=>a.id===loaded.scenarioId)?.name}</strong> · {loaded.turns.length} turns loaded. {loaded.turns.some(t=>t.timestamp===0)?"Some or all timing information is missing.":"Export timestamps are interpreted using this browser's time zone."}</p>
        <Button onClick={()=>{setLoaded(null);setError("");}}>Start a new replay</Button>
      </div>
      <TranscriptPanel title="Imported conversation" scenarioId={loaded.scenarioId} imported={{transcript:loaded.turns,authorization:loaded.authorization}} messages={loaded.turns.map(t=>({id:t.id,message:t.text,timestamp:t.timestamp,sender:t.role==="user"?MessageSender.USER:MessageSender.AVATAR}))}/>
    </>}
    <p className="mt-5 text-sm"><a href="/faculty-forum/data" className="underline">Return to private data export</a></p>
  </div>
}
