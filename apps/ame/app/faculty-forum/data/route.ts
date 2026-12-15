import { cleanParticipantName } from "../../lib/assessmentParticipantName";
import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";
import { dataEnabled, listIndex, parseSession, readIndex } from "../../lib/facultyForumData";
import { makeWorkbook, type Sheet } from "../../lib/facultyForumWorkbook";
import { FACULTY_FORUM_AVATARS } from "../../lib/facultyForumAvatars";
import { archivePath, attemptPath, participantName, readForumArchive, recoverForumArchive, type Recovery, type ForumArchive } from "../../lib/facultyForumTranscript";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;
const headers = { "Cache-Control": "private, no-store, max-age=0", "X-Robots-Tag": "noindex, nofollow, noarchive", "X-Content-Type-Options":"nosniff", "Referrer-Policy":"no-referrer", "X-Frame-Options":"DENY", "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" };
const plain = (message:string,status:number) => new Response(message,{status,headers:{...headers,"Content-Type":"text/plain; charset=utf-8"}});
const hash = (s:string)=>createHash("sha256").update(s).digest();
function authorized(req:NextRequest) {
  const auth=req.headers.get("authorization")??"";
  if(!auth.startsWith("Basic "))return false;
  try {
    const decoded=Buffer.from(auth.slice(6),"base64").toString("utf8");
    return timingSafeEqual(hash(decoded),hash("admin:"+process.env.FACULTY_FORUM_DATA_PASSWORD));
  } catch {return false;}
}
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Faculty Forum | Data Export</title><style>body{font:16px/1.6 Arial,sans-serif;background:#f5f5f5;color:#262626;margin:0}header{background:#282828;color:white;border-bottom:5px solid #cfb87c;padding:18px 5vw}main{max-width:760px;margin:40px auto;padding:28px;background:white;border:1px solid #ddd}h1{margin:0;font-size:26px}label{font-weight:700;display:block;margin-top:18px}input,select,button{font:inherit;padding:10px;border:1px solid #aaa;border-radius:4px;max-width:100%;box-sizing:border-box}button{background:#282828;color:white;border:0;margin-top:24px;font-weight:700;cursor:pointer}small{display:block;color:#666}footer{color:#666;font-size:13px;margin-top:24px}@media(max-width:800px){main{margin:20px 12px}}</style></head><body><header><strong>CU Anschutz | Faculty Forum</strong></header><main><h1>Faculty Forum — Data Export</h1><p>Private administrator access. Export only registered Faculty Forum roleplay sessions, not other projects or separate assessment/feedback calls.</p><form method="get"><input type="hidden" name="download" value="1"><label for="mode">Interaction modality</label><select id="mode" name="mode"><option value="all">Both modalities</option><option value="video">Live Avatar</option><option value="voice">VOI</option></select><label for="avatar">Scenario</label><select id="avatar" name="avatar"><option value="all">All five scenarios</option>${FACULTY_FORUM_AVATARS.map(a=>'<option value="'+a.id+'">'+a.name+'</option>').join("")}</select><label for="from">Start date (UTC, optional)</label><input type="date" name="from" id="from"><label for="to">End date (UTC, optional)</label><input type="date" name="to" id="to"><small>Leave dates blank to export all indexed sessions. Maximum 100 sessions per workbook; use narrower dates for larger datasets.</small><label for="includeUnknown" style="font-weight:400"><input type="checkbox" name="includeUnknown" id="includeUnknown" value="1"> Include individual worksheets for unnamed sessions (including earlier tests)</label><small>Unchecked: omit unnamed individual worksheets only. Every indexed session stays in Summary, and available transcripts and assessments stay in their consolidated worksheets. No records are deleted.</small><label for="recoverId">Prioritize recovery of session ID (optional)</label><input id="recoverId" name="recoverId" type="text" maxlength="36" placeholder="Session UUID"><small>Archived transcripts are used without calling LiveAvatar. Each download attempts recovery of at most four unarchived sessions, with priority given to the selected session ID.</small><button type="submit">Download Excel Report (.xlsx)</button></form><p><a href="/faculty-forum/replay">Import transcript for assessment testing</a> — rerun the original rubric without starting another conversation.</p><p>Includes summary, consolidated transcripts, rubric assessments when generated, and one worksheet per session. Unavailable transcripts and assessment errors are identified in the workbook. Earlier sessions without an index are excluded.</p><footer>Educational data — handle securely and do not redistribute without authorization.</footer></main></body></html>`;
function worksheetLabel(name:string,modality:string,used:Set<string>,seq:number){
  const clean=name.replace(/[\[\]:*?\/\\]/g," ").replace(/^'+|'+$/g,"").trim()||"Unknown";
  const mode=modality==="VOI"?"VOI":"Video";
  for(let n=name?1:seq;;n++){
    const suffix=" - "+mode+" "+String(n).padStart(2,"0");
    const label=clean.slice(0,31-suffix.length).trimEnd()+suffix;
    if(!used.has(label.toLowerCase())){used.add(label.toLowerCase());return label;}
  }
}
type Session=NonNullable<ReturnType<typeof parseSession>>;
function message(e:unknown){return e instanceof Error?e.message:"Unavailable";}
async function collect(s:Session,assessmentFiles:Awaited<ReturnType<typeof listIndex>>,archives:Map<string,ForumArchive>,recoveries:Map<string,Recovery>,archiveErrors:Map<string,string>){
  const errors:string[]=[];
  const recovery=recoveries.get(s.sessionId);
  const saved=archives.get(s.sessionId);
  const archive=saved??recovery?.archive??null;
  const detail=archive?.detail??null;
  const tr=archive?{turns:archive.turns,active:false}:null;
  if(archiveErrors.has(s.sessionId))errors.push(archiveErrors.get(s.sessionId)!);
  if(recovery)errors.push(...recovery.errors);
  if(!archive&&!recovery)errors.push("Transcript recovery queued for a later export.");
  const status=archive?"Available":recovery?.status??"Recovery pending";
  const archiveStatus=saved?"Stored archive":archive?(errors.some(e=>e.includes("archive write failed"))?"Retrieved, archive write failed":"Recovered"):"Not archived";
  const files=assessmentFiles.filter(f=>f.pathname.startsWith("faculty-forum/assessments/"+s.scenario.id+"/"+s.sessionId+"/"));
  const reports=await Promise.all(files.map(f=>readIndex(f).catch(e=>{errors.push("Assessment: "+message(e));return null;})));
  return {s,detail,tr,archive,status,archiveStatus,reports:reports.filter(Boolean),errors};
}
export async function GET(req:NextRequest){
  if(!dataEnabled())return plain("Faculty Forum data export is not enabled. Configure FACULTY_FORUM_DATA_PASSWORD (at least 6 characters) in Vercel.",503);
  if(!authorized(req))return new Response("Administrator authentication required.",{status:401,headers:{...headers,"WWW-Authenticate":'Basic realm="Faculty Forum data", charset="UTF-8"',"Content-Type":"text/plain; charset=utf-8"}});
  const p=req.nextUrl.searchParams;
  const includeUnknown=p.get("includeUnknown")==="1";
  if(p.get("download")!=="1")return new Response(html,{headers:{...headers,"Content-Type":"text/html; charset=utf-8"}});
  const from=p.get("from")||"",to=p.get("to")||"",mode=p.get("mode")||"all",avatar=p.get("avatar")||"all",recoverId=(p.get("recoverId")||"").trim().toLowerCase();
  if(recoverId&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(recoverId))return plain("Invalid recovery session ID.",400);
  const dateValid=(d:string)=>!d||(/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d)));
  if(!dateValid(from)||!dateValid(to)||(from&&to&&from>to)||!["all","video","voice"].includes(mode)||(avatar!=="all"&&!FACULTY_FORUM_AVATARS.some(a=>a.id===avatar)))return plain("Invalid export filters.",400);
  try {
    const deadline=Date.now()+32000;
    const index=await listIndex("sessions/");
    const sessions=index.map(parseSession).filter((s):s is Session=>s!==null).filter(s=>(!from||s.date>=from)&&(!to||s.date<=to)&&(mode==="all"||(mode==="voice")===(s.modality==="VOI"))&&(avatar==="all"||s.scenario.id===avatar||s.scenario.id===avatar+"-voice-only")).sort((a,b)=>a.date.localeCompare(b.date)||String(a.indexUpdatedAt??"").localeCompare(String(b.indexUpdatedAt??""))||a.sessionId.localeCompare(b.sessionId));
    if(sessions.length>100)return plain("Your selection contains "+sessions.length+" sessions. Select a narrower date range (maximum 100 sessions per workbook).",413);
    if(recoverId&&!sessions.some(s=>s.sessionId.toLowerCase()===recoverId))return plain("Recovery session ID is not in the selected Faculty Forum sessions. Check the filters.",400);
    const [assessments,archiveFiles,attemptFiles]=await Promise.all([listIndex("assessments/"),listIndex("transcripts/"),listIndex("archive-attempts/")]);
    const archiveMap=new Map(archiveFiles.map(f=>[f.pathname,f]));
    const attemptMap=new Map(attemptFiles.map(f=>[f.pathname,f]));
    const archives=new Map<string,ForumArchive>(),archiveErrors=new Map<string,string>(),recoveries=new Map<string,Recovery>();
    // Blob reads can run concurrently; LiveAvatar calls are strictly sequential.
    for(let offset=0;offset<sessions.length;offset+=10){
      await Promise.all(sessions.slice(offset,offset+10).map(async s=>{
        const file=archiveMap.get(archivePath(s.scenario.id,s.sessionId));
        if(!file)return;
        try{archives.set(s.sessionId,await readForumArchive(file,s.scenario.id,s.sessionId));}
        catch(e){archiveErrors.set(s.sessionId,"Stored archive read: "+message(e));}
      }));
    }
    const pending=sessions.filter(s=>!archives.has(s.sessionId)).sort((a,b)=>{
      const priority=Number(b.sessionId.toLowerCase()===recoverId)-Number(a.sessionId.toLowerCase()===recoverId);
      if(priority)return priority;
      const at=attemptMap.get(attemptPath(a.scenario.id,a.sessionId))?.uploadedAt??"";
      const bt=attemptMap.get(attemptPath(b.scenario.id,b.sessionId))?.uploadedAt??"";
      return String(at).localeCompare(String(bt))||a.date.localeCompare(b.date);
    });
    for(const s of pending.slice(0,4)){
      if(Date.now()+8000>=deadline)break;
      try{
        const result=await recoverForumArchive(s.scenario.id,s.sessionId,deadline);
        recoveries.set(s.sessionId,result);
        if(result.rateLimited)break;
      }catch(e){recoveries.set(s.sessionId,{archive:null,errors:[message(e)],rateLimited:false,status:"Unavailable"});}
    }
    const summary:Sheet={name:"Summary",widths:[31,26,24,18,40,42,42,24,24,16,16,18,16,22,70,28],rows:[["Sheet","Participant Name","Avatar","Modality","Session ID","Avatar ID","Context ID","Created UTC","Updated UTC","Duration (API)","Credits","Transcript status","Turns","Assessment score","Notes","Archive status"]]};
    const transcripts:Sheet={name:"All Transcripts",widths:[40,26,24,18,14,23,23,90],rows:[["Session ID","Participant Name","Avatar","Modality","Speaker","Relative timestamp (API)","Absolute timestamp (API)","Transcript"]]};
    const rubric:Sheet={name:"Assessments",widths:[40,26,24,18,24,34,12,22,65,65,65,65,65,35,65],rows:[["Session ID","Participant Name","Avatar","Modality","Generated UTC","Criterion","Score","Status","Strength","Improvement","Positive evidence","Improvement evidence","Next step","Rubric version","Rating anchor"]]};
    const notes:Sheet={name:"Export Notes",widths:[28,100],rows:[["Field","Details"],["Scope","Only sessions indexed by Faculty Forum roleplay token creation; other projects, spoken feedback and assessor sessions are excluded."],["Historical limitation","Sessions created before indexing was enabled are excluded. Historical transcripts are recovered in small batches; provider retention or API restrictions may prevent recovery."],["Export version","6 — private transcript archive, bounded historical recovery, all indexed sessions retained"],["Participant names","Inferred from opening participant speech or a direct response to the avatar’s name question. First name is used when only first name is recognized. Verify against transcript; names may be inaccurate."],["Source","Private stored provider transcripts or newly recovered LiveAvatar data; timestamps and duration are in provider units. No transcript is inferred."],["Filters",JSON.stringify({from,to,mode,avatar,includeUnknown,recoverId})],["Generated UTC",new Date().toISOString()],["Data handling","Contains confidential educational conversation data. Restrict access. Scores are formative AI feedback, not summative grades."]]};
    const details:Sheet[]=[];
    const omitted:{id:string;avatar:string;modality:string;date:string;status:string;reason:string}[]=[];
    let i=0;
    const usedNames=new Set([summary.name,transcripts.name,rubric.name,notes.name].map(n=>n.toLowerCase()));
    for(let offset=0;offset<sessions.length;offset+=10){
      const batch=await Promise.all(sessions.slice(offset,offset+10).map(s=>collect(s,assessments,archives,recoveries,archiveErrors)));
      for(const c of batch){
        const {s,detail,tr,archive,status,archiveStatus,reports,errors}=c;
        const participant=participantName(tr?.turns??[])||cleanParticipantName(archive?.participantName??"");
        const includeSheet=!!participant||includeUnknown;
        if(!includeSheet)omitted.push({id:s.sessionId,avatar:s.scenario.name,modality:s.modality,date:String(detail?.created_at??s.date),status,reason:errors.join("; ")||"No participant name recognized"});
        const label=includeSheet?worksheetLabel(participant,s.modality,usedNames,++i):"No individual worksheet";
        const scores=reports.map(r=>r.totalScore===null||r.totalScore===undefined?"Partial":String(r.totalScore)+"/27").join("; ");
        summary.rows.push([label,participant||"Unknown",s.scenario.name,s.modality,s.sessionId,s.scenario.avatarId,s.scenario.contextId,detail?.created_at??s.date,detail?.updated_at,detail?.duration,detail?.credits_consumed,status,tr?.turns.length??0,scores||"Not generated",errors.join("; "),archiveStatus]);
        const sheet:Sheet={name:label,widths:[35,30,26,75,75,75,75,75],rows:[["Field","Value"],["Participant name (transcript-derived)",participant||"Unknown"],["Avatar",s.scenario.name],["Modality",s.modality],["Session ID",s.sessionId],["Avatar ID",s.scenario.avatarId],["Context ID",s.scenario.contextId],["Created UTC",detail?.created_at??s.date],["Transcript status",status],["Assessment score",scores||"Not generated"],["Notes",errors.join("; ")],["Archive status",archiveStatus]]};
        sheet.rows.push([],["FORMATIVE ASSESSMENT"]);
        if(!reports.length)sheet.rows.push(["No assessment available"]);
        for(const r of reports){
          sheet.rows.push([],["Assessment generated",r.generatedAt],["Score",r.totalScore],["Performance band",r.performanceBand],["Complete",r.complete],["Rubric version",r.rubricVersion??"Earlier rubric"],["Criterion","Score","Status","Strength","Improvement","Positive evidence","Improvement evidence","Next step","Rating anchor"]);
          for(const item of r.categories??[]){
            const a=item.result;const evidence=(a?.evidence??[]).map((e:{turnId:string;endTurnId?:string;quote:string;role?:string})=>e.turnId+(e.endTurnId&&e.endTurnId!==e.turnId?"–"+e.endTurnId:"")+" ["+(e.role==="avatar"?s.scenario.name:participant||"Participant")+"]: "+e.quote).join("\n");
            const gap=(a?.improvementEvidence??[]).map((e:{turnId:string;endTurnId?:string;quote:string;role?:string})=>e.turnId+(e.endTurnId&&e.endTurnId!==e.turnId?"–"+e.endTurnId:"")+(e.role==="avatar"?" ["+s.scenario.name+" — context]: ":" ["+(participant||"Participant")+"]: ")+e.quote).join("\n")||(a&&a.score<3?"No verified improvement excerpt supplied.":"");
            rubric.rows.push([s.sessionId,participant||"Unknown",s.scenario.name,s.modality,r.generatedAt,item.title,a?.score,a?.status,a?.strength,a?.improvement,evidence,gap,a?.nextStep,r.rubricVersion??"Earlier rubric",a?item.ratingAnchors?.[a.score]:""]);
            sheet.rows.push([item.title,a?.score,a?.status,a?.strength,a?.improvement,evidence,gap,a?.nextStep,a?item.ratingAnchors?.[a.score]:""]);
          }
        }
        sheet.rows.push([],["FULL TRANSCRIPT"],["Speaker","Relative timestamp (API)","Absolute timestamp (API)","Transcript"]);
        for(const t of tr?.turns??[]){
          const speaker=["user","human"].includes(t.role)?participant||"Participant":["avatar","assistant"].includes(t.role)?s.scenario.name:t.role;
          // Preserve any unusually long turn in multiple cells/rows rather than truncate it.
          const chunks=t.transcript.match(/[\s\S]{1,30000}/g)??[""];
          for(const chunk of chunks){sheet.rows.push([speaker,t.relative_timestamp,t.absolute_timestamp,chunk]);transcripts.rows.push([s.sessionId,participant||"Unknown",s.scenario.name,s.modality,speaker,t.relative_timestamp,t.absolute_timestamp,chunk]);}
        }
        if(includeSheet)details.push(sheet);
      }
    }
    notes.rows.push(["Session order","By UTC session date, then index update time (oldest first)."],["Matching indexed sessions",sessions.length],["Included session worksheets",details.length],["Unnamed individual worksheets omitted (sessions retained in Summary)",omitted.length],["Stored archives read",archives.size],["Historical recovery attempts this export",recoveries.size],["New or newly retrieved transcripts",Array.from(recoveries.values()).filter(r=>r.archive).length],["Transcript recovery still pending",sessions.filter(s=>!archives.has(s.sessionId)&&(!recoveries.get(s.sessionId)?.archive||recoveries.get(s.sessionId)?.errors.some(e=>e.includes("archive write failed")))).length],["Recovery policy","At most four unarchived sessions per export; one provider request at a time. Stop the batch after a rate-limit response; older attempts rotate to the back of the queue."]);
    if(omitted.length){
      notes.rows.push([],["Session without individual worksheet","Avatar","Modality","Created UTC","Transcript status","Reason"]);
      notes.widths=[42,45,22,26,24,70];
      for(const o of omitted)notes.rows.push([o.id,o.avatar,o.modality,o.date,o.status,o.reason]);
    }
    const workbook=makeWorkbook([summary,transcripts,rubric,notes,...details]);
    if(workbook.length>4_000_000)return plain("Workbook exceeds the download size limit. Choose a narrower date range.",413);
    return new Response(new Uint8Array(workbook),{headers:{...headers,"Content-Type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","Content-Disposition":'attachment; filename="Faculty_Forum_v6_'+new Date().toISOString().slice(0,10)+'.xlsx"'}});
  }catch(e){console.error("Faculty Forum export failed.");return plain("Export could not be completed. "+message(e),503);}
}
