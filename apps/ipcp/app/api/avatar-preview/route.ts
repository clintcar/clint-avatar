import { getClinicianAvatarId } from "../../lib/williams";
import { ARIEL_ID, SAM_ID } from "../../lib/rubric";
import { API_URL } from "../secrets";
export async function GET(request: Request) {
  const scenario = new URL(request.url).searchParams.get("scenario");
  if (scenario !== ARIEL_ID && scenario !== SAM_ID) return new Response(null,{status:404});
  try {
    const key = process.env.LIVEAVATAR_API_KEY;
    if (!key) return new Response(null,{status:404});
    const id = await getClinicianAvatarId(scenario);
    const response = await fetch(`${API_URL}/v1/avatars/${encodeURIComponent(id)}`, {headers:{"X-API-KEY":key},signal:AbortSignal.timeout(8000),next:{revalidate:3600}});
    if (!response.ok) return new Response(null,{status:404});
    const data = (await response.json()).data;
    const image = data?.preview_image_url ?? data?.preview_image ?? data?.image_url ?? data?.avatar_image_url;
    if (typeof image !== "string" || !image.startsWith("https://")) return new Response(null,{status:404});
    return Response.redirect(image,302);
  } catch { return new Response(null,{status:404}); }
}
