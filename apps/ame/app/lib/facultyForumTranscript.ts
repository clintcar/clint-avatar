import "server-only";
import { listIndex, readIndex, recordForumTranscript, recordForumArchiveAttempt, type BlobItem } from "./facultyForumData";

export type Turn={role:string;transcript:string;absolute_timestamp:number;relative_timestamp:number};
type SessionDetail={created_at?:string;updated_at?:string;duration?:number;credits_consumed?:number};
export type ForumArchive={version:1;sessionId:string;scenarioId:string;archivedAt:string;participantName:string;detail:SessionDetail|null;turns:Turn[]};
export class ProviderRateLimit extends Error {
  constructor(public retryAfterMs:number){super("LiveAvatar HTTP 429");}
}
const sleep=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
const message=(e:unknown)=>e instanceof Error?e.message:"Unavailable";
async function live(path:string,deadline:number){
  const key=process.env.LIVEAVATAR_API_KEY;
  if(!key)throw Error("LiveAvatar API is not configured.");
  const remaining=deadline-Date.now();
  if(remaining<=0)throw Error("LiveAvatar recovery time budget exhausted.");
  const r=await fetch("https://api.liveavatar.com/v1"+path,{headers:{"X-API-KEY":key},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(Math.max(1,Math.min(6000,remaining)))});
  if(r.status===429){
    const header=r.headers.get("retry-after");
    const seconds=header!==null?Number(header):NaN;
    const delay=Number.isFinite(seconds)?Math.max(0,seconds*1000):header?Math.max(0,Date.parse(header)-Date.now()):2000;
    throw new ProviderRateLimit(Number.isFinite(delay)?delay:2000);
  }
  if(!r.ok)throw Error("LiveAvatar HTTP "+r.status);
  const j=await r.json();if(!j.data)throw Error("LiveAvatar data unavailable.");
  return j.data;
}
async function pacedLive(path:string,deadline:number,retry:boolean){
  // A short delay between requests reduces burst pressure; a long Retry-After
  // is deferred to the next export instead of exceeding the function budget.
  await sleep(300);
  try{return await live(path,deadline);}
  catch(e){
    if(!retry||!(e instanceof ProviderRateLimit)||e.retryAfterMs>3000||Date.now()+e.retryAfterMs+7000>=deadline)throw e;
    await sleep(Math.max(1000,e.retryAfterMs));
    return live(path,deadline);
  }
}
async function getTranscript(id:string,deadline:number,retry:boolean){
  const turns:Turn[]=[];let cursor:number|undefined;let active=false;
  for(let i=0;i<100;i++){
    const page=await pacedLive("/sessions/"+id+"/transcript"+(cursor!==undefined?"?start_timestamp="+cursor:""),deadline,retry);
    if(!Array.isArray(page.transcript_data))throw Error("Invalid transcript response.");
    active=active||!!page.session_active;
    for(const t of page.transcript_data){
      if(typeof t.transcript!=="string"||!t.transcript.trim()||typeof t.role!=="string")continue;
      if(!turns.some(x=>x.absolute_timestamp===t.absolute_timestamp&&x.role===t.role&&x.transcript===t.transcript))turns.push({role:t.role,transcript:t.transcript,absolute_timestamp:t.absolute_timestamp,relative_timestamp:t.relative_timestamp});
    }
    if(page.next_timestamp===null||page.next_timestamp===undefined)return {turns,active};
    if(typeof page.next_timestamp!=="number"||page.next_timestamp===cursor)throw Error("Transcript pagination did not advance.");
    cursor=page.next_timestamp;
  }
  throw Error("Transcript pagination limit exceeded.");
}
export function participantName(turns:Turn[]) {
  const stop=/^(?:and|from|with|here|today|your|the|a|an|at|in|for|to|going|glad|happy|sorry|not|really|very|just|looking|meeting|thank|thanks|doing|fine|well|ready|concerned|interested|excited|worried|working|hoping|wondering|can|could|would|will|please|my|you|we|this|that|is|was|have|want|need|prefer|rather|no|yes|sure|okay|ok|good|morning|afternoon|nice|meet|don't|don’t|decline|anonymous)$/i;
  const parse=(raw:string,min:number,max:number)=>{
    const words=raw.trim().replace(/^(?:sure|yes|okay|of course)[,.! ]+/i,"").split(/\s+/);
    const cut=words.findIndex(w=>stop.test(w));
    const parts=cut<0?words:words.slice(0,cut);
    if(parts.length<min||parts.length>max||!parts.every(w=>/^\p{L}[\p{L}\p{M}'’.-]*$/u.test(w)))return "";
    return parts.join(" ");
  };
  let asked=false,firstName="",lastAsked=false,userTurns=0;
  for(const t of turns){
    const spoken=t.transcript.trim();
    if(["avatar","assistant"].includes(t.role)){
      if(/\b(?:full name|first and last name|first name and last name|what(?:'s| is) your name|tell me your name)\b/i.test(spoken)){asked=true;lastAsked=false;}
      else if(/\b(?:last name|surname|family name)\b/i.test(spoken)&&firstName){lastAsked=true;}
      continue;
    }
    if(!["user","human"].includes(t.role))continue;
    if(++userTurns>5)break;
    const explicit=/(?:\bmy name is\b|^\s*(?:(?:hi|hello|hey)[,.! ]+)?(?:i am|i['’]m|this is)\b)\s+([^,.!?;\n]+)/iu.exec(spoken);
    if(explicit){
      const name=parse(explicit[1]!,2,5);
      if(name)return name;
      if(!firstName)firstName=parse(explicit[1]!,1,1);
    }
    if(lastAsked&&firstName){
      const raw=spoken.replace(/^\s*(?:my last name is|my surname is|my family name is|it['’]s|it is)\s+/i,"").split(/[,.!?;\n]/)[0]??"";
      const last=parse(raw,1,3);
      if(last)return firstName+" "+last;
      lastAsked=false;asked=false;
    }
    if(asked){
      const raw=(explicit?.[1]??spoken).replace(/^\s*(?:sure|yes|okay|of course)[,.! ]+/i,"").split(/[,.!?;\n]/)[0]??"";
      const name=parse(raw,2,5);
      if(name)return name;
      firstName=parse(raw,1,1)||firstName;
      asked=false;
    }
  }
  return firstName;
}

export const archivePath=(scenarioId:string,sessionId:string)=>"faculty-forum/transcripts/"+scenarioId+"/"+sessionId+".json";
export const attemptPath=(scenarioId:string,sessionId:string)=>"faculty-forum/archive-attempts/"+scenarioId+"/"+sessionId+".json";
export async function readForumArchive(item:BlobItem,scenarioId:string,sessionId:string):Promise<ForumArchive>{
  const raw=await readIndex(item) as ForumArchive;
  if(raw?.version!==1||raw.scenarioId!==scenarioId||raw.sessionId!==sessionId||!Array.isArray(raw.turns)||!raw.turns.length||typeof raw.participantName!=="string")throw Error("Invalid stored transcript archive.");
  return raw;
}
export type Recovery={archive:ForumArchive|null;errors:string[];rateLimited:boolean;status:"Available"|"Active / incomplete"|"Empty"|"Unavailable"};
export async function recoverForumArchive(scenarioId:string,sessionId:string,deadline:number,retry=true):Promise<Recovery>{
  const errors:string[]=[];
  try{
    const existing=(await listIndex("transcripts/"+scenarioId+"/"+sessionId+".json")).find(f=>f.pathname===archivePath(scenarioId,sessionId));
    if(existing)return {archive:await readForumArchive(existing,scenarioId,sessionId),errors,rateLimited:false,status:"Available"};
  }catch(e){errors.push("Archive lookup: "+message(e));}
  try{await recordForumArchiveAttempt(scenarioId,sessionId);}catch(e){errors.push("Recovery tracking: "+message(e));}
  let tr:{turns:Turn[];active:boolean};
  try{tr=await getTranscript(sessionId,deadline,retry);}
  catch(e){return {archive:null,errors:[...errors,message(e)],rateLimited:e instanceof ProviderRateLimit,status:"Unavailable"};}
  if(tr.active||!tr.turns.length)return {archive:null,errors:[...errors,tr.active?"Conversation still saving.":"Transcript empty; recovery may be retried."],rateLimited:false,status:tr.active?"Active / incomplete":"Empty"};
  // Only archive a completed, nonempty provider transcript. Assessment results
  // remain independent, and an unfinished transcript never overwrites a saved one.
  let detail:SessionDetail|null=null,rateLimited=false;
  try{
    const d=await pacedLive("/sessions/"+sessionId,deadline,false);
    detail={created_at:d.created_at,updated_at:d.updated_at,duration:d.duration,credits_consumed:d.credits_consumed};
  }catch(e){errors.push("Session metadata: "+message(e));rateLimited=e instanceof ProviderRateLimit;}
  const archive:ForumArchive={version:1,sessionId,scenarioId,archivedAt:new Date().toISOString(),participantName:participantName(tr.turns),detail,turns:tr.turns};
  try{
    await recordForumTranscript(scenarioId,sessionId,archive);
  }catch(e){errors.push("Transcript retrieved but archive write failed: "+message(e));}
  return {archive,errors,rateLimited,status:"Available"};
}
