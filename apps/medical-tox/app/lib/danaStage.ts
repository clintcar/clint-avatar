import "server-only";
type Row = { id: string; name: string };
const key = () => process.env.LIVEAVATAR_API_KEY || "";
function normalize(v:string){return v.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();}
async function list(kind:"avatars"|"contexts"): Promise<Row[]> {
  if (!key()) throw new Error("LIVEAVATAR_API_KEY has not been configured on this Vercel project.");
  const all: Row[]=[];
  for(let page=1;page<=6;page++){
    const response=await fetch(`https://api.liveavatar.com/v1/${kind}?page_size=100&page=${page}`,{headers:{"X-API-KEY":key()},cache:"no-store"});
    if(!response.ok) throw new Error(`Unable to retrieve LiveAvatar ${kind} (HTTP ${response.status}).`);
    const data=(await response.json()).data;
    if(!Array.isArray(data?.results)) throw new Error("Unexpected LiveAvatar configuration response.");
    all.push(...data.results.filter((v:Row)=>typeof v.id==="string"&&typeof v.name==="string"));
    if(!data.next||!data.results.length)break;
  }
  return all;
}
function unique(rows:Row[], names:string[], label:string){
  const exact=rows.filter(r=>names.some(n=>normalize(r.name)===normalize(n)));
  if(exact.length===1)return exact[0]?.id ?? "";
  if(exact.length>1)throw new Error(`Multiple ${label} configurations matched. Set explicit Dana IDs in Vercel environment variables.`);
  return "";
}
export async function resolveDanaStage(id:string) {
 if(id!=="dana-1"&&id!=="dana-2")throw new Error("Unknown Medical Toxicology stage.");
 const first=id==="dana-1";
 let avatarId=process.env[first?"DANA1_AVATAR_ID":"DANA2_AVATAR_ID"]||process.env.DANA_AVATAR_ID||"";
 let contextId=process.env[first?"DANA1_CONTEXT_ID":"DANA2_CONTEXT_ID"]||"";
 if(!avatarId){
   const rows=await list("avatars");
   avatarId=unique(rows,first?["Dana Ralph 1","Dana 1"]:["Dana Ralph 2","Dana 2"],"avatar");
   if(!avatarId)avatarId=unique(rows,["Dana Ralph","Dana"],"avatar");
   if(!avatarId)throw new Error("Dana avatar not found in LiveAvatar. Add DANA_AVATAR_ID (or stage-specific IDs) in Vercel settings.");
 }
 if(!contextId){
   const rows=await list("contexts");
   contextId=unique(rows,first?["Dana Ralph 1","Dana 1","DANA RALPH 1"]:["Dana Ralph 2","Dana 2","DANA RALPH 2"],"context");
   if(!contextId)throw new Error(`Dana ${first?"1":"2"} context not found. Add DANA${first?"1":"2"}_CONTEXT_ID in Vercel settings.`);
 }
 return {avatarId,contextId};
}
