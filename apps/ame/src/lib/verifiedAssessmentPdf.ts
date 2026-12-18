import type { VerifiedReport } from "./verifiedAssessment";
import { FACULTY_FORUM_ALL } from "../../app/lib/facultyForumAvatars";
import { assessmentParticipantName } from "../../app/lib/assessmentParticipantName";
import { timingFor, elapsedLabel } from "../../app/lib/assessmentTiming";
import { groupAssessmentTurns,evidenceRangeLabel } from "../../app/lib/assessmentTranscript";

const CHARCOAL = [34, 34, 34] as const,
  GOLD = [207, 184, 124] as const,
  INK = [37, 37, 37] as const,
  MUTED = [96, 96, 96] as const,
  PALE = [245, 245, 244] as const;
const clean = (s: string) =>
  String(s ?? "")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/[^\x20-\x7e\n]/g, " ");
async function reportPortrait(scenarioId:string) {
  const avatar = FACULTY_FORUM_ALL.find(a=>a.id===scenarioId);
  if(!avatar)return null;
  let url = "";
  try {
    const response=await fetch(avatar.previewImage+"&format=image",{signal:AbortSignal.timeout(12000)});
    if(!response.ok) return null;
    url=URL.createObjectURL(await response.blob());
    const image=new Image();
    image.src=url;
    await image.decode();
    if(!image.naturalWidth||!image.naturalHeight)return null;
    const scale=Math.min(1,700/Math.max(image.naturalWidth,image.naturalHeight));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const ctx=canvas.getContext("2d");
    if(!ctx)return null;
    ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    return {jpeg:canvas.toDataURL("image/jpeg",0.88),width:canvas.width,height:canvas.height};
  }catch{return null;}finally{if(url)URL.revokeObjectURL(url);}
}
async function buildVerifiedReportPdf(report: VerifiedReport) {
  const { jsPDF } = await import("jspdf");
  const isForum=report.scenarioId.startsWith("faculty-forum-");
  const portrait=isForum?await reportPortrait(report.scenarioId):null;
  const participantLabel=report.participantName||assessmentParticipantName(report.transcript,report.avatarName)||"Participant";
  const timing=timingFor(report.transcript);
  const turnTime=(id:string,end?:string)=>{const a=elapsedLabel(timing.offsets[report.transcript.findIndex(t=>t.id===id)]??null);const b=end?elapsedLabel(timing.offsets[report.transcript.findIndex(t=>t.id===end)]??null):a;return a===b?a:a+"–"+b;};
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const left = 18,
    right = 192,
    bottom = 275;
  let y = 25;
  const color = (c: readonly [number, number, number]) =>
    doc.setTextColor(c[0], c[1], c[2]);
  const fill = (c: readonly [number, number, number]) =>
    doc.setFillColor(c[0], c[1], c[2]);
  const page = () => {
    doc.addPage();
    y = 23;
  };
  const space = (h: number) => {
    if (y + h > bottom) page();
  };
  const txt = (
    s: string,
    size = 9,
    width = 173,
    indent = left,
    tint: readonly [number, number, number] = INK,
    spacing = 1.45,
  ) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(size);
    color(tint);
    const lines = doc.splitTextToSize(clean(s), width) as string[];
    for (const line of lines) {
      space(size * 0.3528 * spacing + 1);
      doc.text(line, indent, y);
      y += size * 0.3528 * spacing;
    }
    y += 2.5;
  };
  const head = (label: string, size = 13) => {
    space(14);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(size);
    color(CHARCOAL);
    doc.text(clean(label), left, y);
    y += 9;
  };
  fill(CHARCOAL);
  doc.rect(0, 0, 210, 16, "F");
  fill(GOLD);
  doc.rect(0, 16, 210, 1.7, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  color([255, 255, 255]);
  doc.text("CU ANSCHUTZ  |  ACADEMY OF MEDICAL EDUCATORS", left, 10.5);
  head("Conversation Assessment Report", 17);
  const portraitTop=y-3;
  const headerWidth=portrait?122:171;
  txt(report.projectTitle, 11, headerWidth, left, CHARCOAL);
  txt("Participant: "+participantLabel,10,headerWidth);
  txt("Avatar: " + report.avatarName, 10, headerWidth);
  txt(
    "Generated: " + new Date(report.generatedAt).toLocaleString(),
    8,
    headerWidth,
    left,
    MUTED,
  );
  txt(timing.spanMs===null?"Recorded transcript span unavailable":"Recorded transcript span: "+elapsedLabel(timing.spanMs)+" ("+timing.timedTurns+"/"+timing.totalTurns+" timed turns)",8,headerWidth,left,MUTED);
  if(portrait){
    const ratio=Math.min(43/portrait.width,34/portrait.height);
    const w=portrait.width*ratio,h=portrait.height*ratio;
    doc.addImage(portrait.jpeg,"JPEG",right-43+(43-w)/2,portraitTop+(34-h)/2,w,h);
    y=Math.max(y,portraitTop+37);
  } else if(isForum){txt("Avatar reference image unavailable.",8,171,left,MUTED);}
  fill(PALE);
  doc.roundedRect(left, y - 3, 174, 19, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  color(CHARCOAL);
  doc.text(
    report.complete
      ? "All assessment categories verified"
      : "PARTIAL ASSESSMENT - some categories were not verified",
    left + 5,
    y + 4,
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  color(MUTED);
  doc.text(
    report.categories.filter((c) => c.result).length +
      " of " +
      report.categories.length +
      " rubric categories assessed",
    left + 5,
    y + 11,
  );
  y += 23;
  txt(
    report.complete
      ? `AME score: ${report.totalScore}/27 — ${report.performanceBand}. Each criterion is scored 1 (Not Done), 2 (Attempted but room for improvement), or 3 (Successfully done). Ratings 2 and 3 require verified participant quotations.`
      : "Partial assessment: overall score withheld until all nine AME categories are verified.",
    9,
    173,
    left,
    MUTED,
  );
  head("Rubric assessment", 14);
  for (const [i, c] of report.categories.entries()) {
    space(23);
    fill(CHARCOAL);
    doc.roundedRect(left, y - 6, 174, 12, 1.5, 1.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.4);
    color([255, 255, 255]);
    const label = i + 1 + ". " + c.title;
    const row = doc.splitTextToSize(clean(label), 135) as string[];
    if (row.length > 1) {
      doc.text(row[0] ?? "", left + 4, y + 0.7);
      doc.text(row[1] ?? "", left + 4, y + 4.1);
    } else doc.text(label, left + 4, y + 1);
    const status = !c.result
      ? "NOT REVIEWED"
      : c.result.status === "observed"
        ? "OBSERVED"
        : c.result.status === "not_observed"
          ? "NOT OBSERVED"
          : "NOT ASSESSABLE";
    doc.setFontSize(7);
    doc.text(c.result ? `${c.result.score}/3` : status, right - 4, y + 1, {
      align: "right",
    });
    y += 12;
    if(c.ratingAnchors){
      if(c.result)txt("Rating anchor "+c.result.score+": "+c.ratingAnchors[c.result.score]+(c.result.status==="insufficient_evidence"?" (provisional: insufficient evidence)":""),8.5,169,left+2,MUTED,1.35);
      else for(const score of [1,2,3] as const)txt(score+" — "+c.ratingAnchors[score],8,169,left+2,MUTED,1.35);
    }else txt("Look-fors: " + c.lookFors.join("; "), 8, 169, left + 2, MUTED, 1.35);
    if (!c.result) {
      txt(
        "Assessment unavailable. No evidence or conclusion has been assigned for this category.",
        9,
        169,
        left + 2,
        MUTED,
      );
      y += 3;
      continue;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    color(CHARCOAL);
    space(7);
    doc.text("Strength", left + 2, y);
    y += 5;
    txt(c.result.strength, 9.2, 166, left + 2);
    for (const e of c.result.evidence) {
      const sourceLabel = evidenceRangeLabel(e.turnId,e.endTurnId) + " ["+turnTime(e.turnId,e.endTurnId)+"] "+(e.role === "avatar" ? report.avatarName : participantLabel)+": ";
      const quote = sourceLabel + '"' + e.quote + '"';
      const lines = doc.splitTextToSize(clean(quote), 154) as string[];
      const h = Math.max(13, lines.length * 4.4 + 9);
      space(h + 3);
      fill(PALE);
      doc.roundedRect(left + 2, y - 3, 170, h, 1.5, 1.5, "F");
      fill(GOLD);
      doc.rect(left + 2, y - 3, 1.5, h, "F");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      color(INK);
      doc.text(lines, left + 7, y + 3);
      y += h + 2;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    color(CHARCOAL);
    space(7);
    doc.text("Opportunity for improvement", left + 2, y);
    y += 5;
    txt(c.result.improvement, 9.2, 167, left + 2);
    {
      for(const e of c.result.improvementEvidence??[]){
        const label=e.role==="avatar"?"Missed opportunity context ("+report.avatarName+")":"Evidence for improvement ("+participantLabel+")";
        txt(label+" - "+evidenceRangeLabel(e.turnId,e.endTurnId)+" ["+turnTime(e.turnId,e.endTurnId)+']: "'+e.quote+'"',9,166,left+3,MUTED);
      }
      if(c.result.score<3&&!c.result.improvementEvidence?.length){
        txt(c.result.status==="insufficient_evidence"?"Insufficient evidence: no verified improvement excerpt was supplied.":"No verified improvement excerpt was supplied. See the omission or improvement explanation and the full transcript.",8.5,166,left+3,MUTED);
      }
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    color(CHARCOAL);
    space(7);
    doc.text("Next practice step", left + 2, y);
    y += 5;
    txt(c.result.nextStep, 9.2, 167, left + 2);
    y += 4;
  }
  if(report.closingPrompts.length){
  head("Scenario reflection questions", 12);
  txt(
    "These are the original scenario-specific prompts for reflection; they are not fabricated answers from the avatar.",
    8.5,
    171,
    left,
    MUTED,
  );
  for (const c of report.closingPrompts) txt(c.prompt, 9, 168, left + 2);
  }
  head("Assessment limitations", 12);
  for (const item of report.limitations)
    txt("- " + item, 8.4, 170, left, MUTED);
  page();
  head("Conversation transcript", 15);
  txt(
    "The assessment evaluates participant wording. Adjacent same-speaker fragments are grouped without rewriting. Original turn IDs and elapsed timestamp ranges are preserved; these are not exact speech durations or pauses.",
    8.5,
    172,
    left,
    MUTED,
  );
  for (const t of groupAssessmentTurns(report.transcript)) {
    const endId=t.sourceTurnIds[t.sourceTurnIds.length-1];
    const label = t.role==="user"?participantLabel:report.avatarName;
    const lines = doc.splitTextToSize(clean(t.text), 160) as string[];
    const h = lines.length * 4.3 + 11;
    space(h + 4);
    fill(t.role === "user" ? [237, 245, 241] : PALE);
    doc.roundedRect(left, y - 4, 174, h, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    color(CHARCOAL);
    doc.text(clean(evidenceRangeLabel(t.id,endId) + "  ["+turnTime(t.id,endId)+"]  " + label), left + 5, y + 1);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    color(INK);
    doc.text(lines, left + 5, y + 6);
    y += h + 4;
  }
  const pages = doc.getNumberOfPages();
  for (let n = 1; n <= pages; n++) {
    doc.setPage(n);
    fill(GOLD);
    doc.rect(left, 282, 174, 0.6, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    color(MUTED);
    doc.text("CU ANSCHUTZ  /  AME FEEDBACK PRACTICE", left, 290);
    doc.text(n + " / " + pages, right, 290, { align: "right" });
  }
  return doc;
}

export async function createVerifiedReportPdf(report: VerifiedReport): Promise<Blob> {
  return (await buildVerifiedReportPdf(report)).output("blob");
}

export async function downloadVerifiedReport(report: VerifiedReport) {
  (await buildVerifiedReportPdf(report)).save("AME-" + report.scenarioId + "-verified-assessment.pdf");
}
