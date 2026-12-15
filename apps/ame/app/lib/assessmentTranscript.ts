import { timestampMs } from "./assessmentTiming";
export type SourceTurn={id:string;role:"user"|"avatar";text:string;timestamp:number};
type Segment={turnId:string;start:number;end:number};
export type SpeakerBlock=SourceTurn&{sourceTurnIds:string[];lastTimestamp:number;segments:Segment[]};
// Join only adjacent same-speaker fragments. Preserve words, order, source IDs,
// and original timestamps; do not deduplicate, correct grammar, or infer speech.
export function groupAssessmentTurns(turns:readonly SourceTurn[]):SpeakerBlock[]{
  const blocks:SpeakerBlock[]=[];
  for(const t of turns){
    const text=t.text.trim();
    if(!text)continue;
    const last=blocks[blocks.length-1];
    const a=timestampMs(last?.lastTimestamp),b=timestampMs(t.timestamp);
    const nearby=a===null||b===null||(b>=a&&b-a<=15000);
    if(last&&last.role===t.role&&nearby&&last.text.length+text.length+1<=1800){
      const start=last.text.length+1;
      last.text+=" "+text;
      last.segments.push({turnId:t.id,start,end:start+text.length});
      last.sourceTurnIds.push(t.id);last.lastTimestamp=t.timestamp;
    }else blocks.push({...t,text,lastTimestamp:t.timestamp,sourceTurnIds:[t.id],segments:[{turnId:t.id,start:0,end:text.length}]});
  }
  return blocks;
}
function words(s:string){return Array.from(s.matchAll(/[\p{L}\p{N}]+/gu)).map(m=>({word:m[0].toLocaleLowerCase("en"),start:m.index,end:m.index+m[0].length}));}
type Match={start:number;end:number};
function matches(text:string,quote:string):Match[]{
  const exact:Match[]=[];
  for(let i=text.indexOf(quote);i>=0;i=text.indexOf(quote,i+1))exact.push({start:i,end:i+quote.length});
  if(exact.length)return exact;
  const wanted=words(quote),actual=words(text);
  if(wanted.length<3)return [];
  const found:Match[]=[];
  for(let i=0;i<=actual.length-wanted.length;i++)if(wanted.every((w,j)=>actual[i+j]?.word===w.word))found.push({start:actual[i]!.start,end:actual[i+wanted.length-1]!.end});
  return found;
}
export type ResolvedQuote={turnId:string;endTurnId?:string;quote:string;role:SourceTurn["role"]};
export function resolveAssessmentQuote(turns:readonly SourceTurn[],blocks:readonly SpeakerBlock[],turnId:string,raw:string,expectedRole?:"user"|"avatar"):ResolvedQuote|null{
  const referenced=turns.find(t=>t.id===turnId);
  if(!referenced||expectedRole&&referenced.role!==expectedRole||!raw.trim())return null;
  const direct=matches(referenced.text,raw)[0];
  if(direct)return {turnId,quote:referenced.text.slice(direct.start,direct.end),role:referenced.role};
  const block=blocks.find(b=>b.sourceTurnIds.includes(turnId));
  function result(b:SpeakerBlock,m:Match):ResolvedQuote|null{
    const covered=b.segments.filter(s=>s.end>m.start&&s.start<m.end);
    if(!covered.length)return null;
    const first=covered[0]!.turnId,last=covered[covered.length-1]!.turnId;
    return {turnId:first,...(last!==first?{endTurnId:last}:{}),quote:b.text.slice(m.start,m.end),role:b.role};
  }
  if(block){
    const found=matches(block.text,raw);
    if(found.length===1)return result(block,found[0]!);
    if(found.length>1)return null;
  }
  // A mistaken ID may be repaired only for a sufficiently specific quotation
  // with a unique same-role occurrence in the authoritative transcript.
  if(words(raw).length<5)return null;
  const candidates=blocks.filter(b=>b.role===referenced.role).flatMap(b=>matches(b.text,raw).map(m=>({b,m})));
  return candidates.length===1?result(candidates[0]!.b,candidates[0]!.m):null;
}
export const transcriptGroupingInstruction="The transcript is grouped into adjacent same-speaker blocks for readability. Each block has an id (its first original source ID) and sourceTurnIds. Quote one exact continuous excerpt from a single block, using its id. Do not join nonadjacent blocks or different speakers, omit words from inside a quote, or add words. The verifier will map the quote back to its original source turn(s).";
export function evidenceRangeLabel(first:string,last?:string){return last&&last!==first?first+"–"+last:first;}
