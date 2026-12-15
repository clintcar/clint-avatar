export type ImportedTurn={id:string;role:"user"|"avatar";text:string;timestamp:number};
export function parseImportedTranscript(text:string):ImportedTurn[]{
  if(text.length>45000)throw Error("The transcript exceeds the 45,000-character assessment limit.");
  const turns:ImportedTurn[]=[];
  for(const line of text.replace(/^\uFEFF/,"").split(/\r?\n/)){
    if(!line.trim())continue;
    const match=/^\s*(?:\[([^\]]+)\]\s*)?(You|Participant|Educator|User|Human|Avatar|Assistant|Simulated learner)\s*:\s*(.*)$/i.exec(line);
    if(match){
      const stamp=match[1]?Date.parse(match[1]):NaN;
      const role=/^(you|participant|educator|user|human)$/i.test(match[2]!)?"user":"avatar";
      turns.push({id:"T"+(turns.length+1),role,text:match[3]??"",timestamp:Number.isFinite(stamp)&&stamp>=0?stamp:0});
    }else if(turns.length){turns[turns.length-1]!.text+="\n"+line;}
    else throw Error("Expected a transcript starting with You: or Avatar: (optionally preceded by a timestamp).");
  }
  if(turns.some(t=>!t.text.trim()))throw Error("A speaker turn is empty. Check the transcript.");
  if(turns.length>500||JSON.stringify(turns).length>45000)throw Error("The transcript exceeds the assessment size limit (500 turns / 45,000 serialized characters).");
  if(!turns.some(t=>t.role==="user")||!turns.some(t=>t.role==="avatar"))throw Error("The transcript must contain both educator and avatar turns.");
  return turns;
}
