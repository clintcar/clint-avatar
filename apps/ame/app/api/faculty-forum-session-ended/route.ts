import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { FACULTY_FORUM_ALL } from "../../lib/facultyForumAvatars";
import { dataEnabled, recordForumSession } from "../../lib/facultyForumData";
import { recoverForumArchive } from "../../lib/facultyForumTranscript";
export const maxDuration = 60;
export async function POST(req: NextRequest) {
  try {
    if (req.headers.get("origin") !== req.nextUrl.origin) return NextResponse.json({error:"Invalid origin."},{status:403});
    if (!dataEnabled()) return NextResponse.json({ok:true,trackingEnabled:false});
    const {scenarioId,sessionId} = await req.json();
    if (typeof sessionId !== "string" || !FACULTY_FORUM_ALL.some(a=>a.id===scenarioId)) return NextResponse.json({error:"Unknown session."},{status:400});
    const signed = (await cookies()).get("ame_review_session_"+scenarioId)?.value ?? "";
    const [payload,signature,...extra] = signed.split(".");
    const key = process.env.SESSION_SIGNING_SECRET || process.env.LIVEAVATAR_API_KEY;
    if (!key || !payload || !signature || extra.length) return NextResponse.json({error:"Session authorization missing."},{status:401});
    const expected = createHmac("sha256",key).update(payload).digest("base64url");
    if (expected.length !== signature.length || !timingSafeEqual(Buffer.from(expected),Buffer.from(signature))) return NextResponse.json({error:"Invalid session authorization."},{status:401});
    const claim = JSON.parse(Buffer.from(payload,"base64url").toString());
    if (claim.scenarioId!==scenarioId || claim.sessionId!==sessionId || typeof claim.expires!=="number" || claim.expires<Date.now() || typeof claim.createdAt!=="string") return NextResponse.json({error:"Session authorization expired or mismatched."},{status:409});
    await recordForumSession(scenarioId,sessionId,claim.createdAt,true);
    // Index confirmation is independent of transcript availability.
    try {
      await new Promise<void>(resolve=>setTimeout(resolve,1200));
      const recovery=await recoverForumArchive(scenarioId,sessionId,Date.now()+18000);
      if(!recovery.archive||recovery.errors.some(e=>e.includes("archive write failed"))) console.warn("Faculty Forum transcript archive pending recovery.");
      return NextResponse.json({ok:true,trackingEnabled:true,archiveReady:!!recovery.archive&&!recovery.errors.some(e=>e.includes("archive write failed"))});
    } catch {
      console.warn("Faculty Forum transcript archive pending recovery.");
      return NextResponse.json({ok:true,trackingEnabled:true,archiveReady:false});
    }
  } catch(e) {
    console.error("Faculty Forum end index confirmation failed:",e instanceof Error?e.message:"Unknown failure");
    return NextResponse.json({error:"Session collection could not be confirmed. Please notify the Faculty Forum administrator."},{status:503});
  }
}
