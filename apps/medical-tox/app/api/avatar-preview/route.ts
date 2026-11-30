import { resolveDanaStage } from "../../lib/danaStage";
export async function GET(request:Request){
 const stage=new URL(request.url).searchParams.get("stage");
 if(stage!=="dana-1"&&stage!=="dana-2")return new Response("Unknown stage",{status:400});
 try{
  const {avatarId}=await resolveDanaStage(stage);
  const key=process.env.LIVEAVATAR_API_KEY;
  if(!key)throw Error("Missing credentials");
  const response=await fetch("https://api.liveavatar.com/v1/avatars/"+encodeURIComponent(avatarId),{headers:{"X-API-KEY":key},next:{revalidate:3600},signal:AbortSignal.timeout(10000)});
  const data=await response.json();
  const image=data?.data?.preview_url;
  if(!response.ok||typeof image!=="string")throw Error("Preview unavailable");
  const url=new URL(image);
  if(url.protocol!=="https:")throw Error("Preview URL unavailable");
  return new Response(null,{status:307,headers:{Location:image,"Cache-Control":"public, max-age=180, s-maxage=3600"}});
 }catch{return Response.redirect(new URL("/dana-placeholder.svg",request.url),307)}
}