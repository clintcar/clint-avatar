// Preserve source timestamps and turn IDs. Interpret recognizable Unix
// absolute timestamps (seconds or milliseconds); 0/missing is never midnight.
export function timestampMs(value:unknown):number|null{
  if(typeof value!=="number"||!Number.isFinite(value))return null;
  if(value>=1e12&&value<1e13)return value;
  if(value>=1e9&&value<1e10)return value*1000;
  return null;
}
export function elapsedLabel(ms:number|null):string{
  if(ms===null||!Number.isFinite(ms)||ms<0)return "Time unavailable";
  const seconds=Math.floor(ms/1000);
  return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
}
export function timingFor<T extends {timestamp:number}>(turns:readonly T[]){
  const stamps=turns.map(t=>timestampMs(t.timestamp));
  const known=stamps.filter((t):t is number=>t!==null);
  const origin=known[0]??null;
  const ordered=known.every((t,i)=>i===0||t>=known[i-1]!);
  const offsets=stamps.map(t=>t===null||origin===null||!ordered?null:t-origin);
  return {offsets,origin,timedTurns:known.length,totalTurns:turns.length,ordered,
    spanMs:ordered&&known.length>=2?known[known.length-1]!-known[0]!:null,
    firstTurnTimed:stamps[0]!=null,lastTurnTimed:stamps[stamps.length-1]!=null};
}
export const TIMING_ASSESSMENT_INSTRUCTION = `For category appropriate-time, explicitly evaluate opportunities for dialogue and reflection, not just clock duration. Use supplied elapsedSeconds and timing summary when available. Consider asking whether now is a good time, inviting a response, allowing the other person to answer, and whether the exchange remains focused. Cite exact participant wording and turn ID for demonstrated strengths; refer to adjacent avatar responses as context. A meaningful exchange can demonstrate appropriate time allocation even without audio or a known session duration. Apply the exact original anchors: 1 rushed or too long, 2 adequate but uneven, 3 all issues addressed with appropriate timing. Consider the entire exchange; an opening readiness check alone is insufficient for 3 and its absence does not automatically reduce the rating. Do not require a minimum duration, an explicit statement about time, or a literal pause to award credit. Elapsed timestamps mark recorded transcript events, not exact start/end of speech: intervals are not silence, interruption, talk time, or proof of rushing. Do not infer timing that is not supported. A score of 2 or 3 requires actual participant evidence; do not automatically award a score based on timestamps. If genuinely insufficient evidence remains, use status insufficient_evidence, score 1 under the existing provisional scoring rule, and explicitly identify what cannot be assessed. Distinguish that from a demonstrated omission. Do not claim timestamps are missing when timedTurns indicates otherwise. Use the same existing rubric and quotation rules.`;
