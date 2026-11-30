import type { VerifiedReport } from "./verifiedAssessment";
const INK=[30,30,30] as const, GOLD=[207,184,124] as const, GREY=[96,96,96] as const;
function clean(s:string){return String(s||"").replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^\x20-\x7e\n]/g," ");}
function points(r:VerifiedReport){return r.categories.reduce((n,c)=>n+(c.result?.status==="observed"?(c.maxPoints||0):c.result?.status==="partial"?1:0),0);}
export async function downloadVerifiedReport(report:VerifiedReport){
 const {jsPDF}=await import("jspdf");const pdf=new jsPDF({unit:"mm",format:"a4"}); const L=18,R=192,B=276; let y=24;
 const rgb=(c:readonly[number,number,number])=>pdf.setTextColor(...c);
 const addPage=()=>{pdf.addPage();y=24;};
 const need=(h:number)=>{if(y+h>B)addPage();};
 const text=(s:string,size=9,weight:"normal"|"bold"="normal",color:readonly[number,number,number]=INK,indent=L,width=174)=>{
   pdf.setFont("helvetica",weight);pdf.setFontSize(size);rgb(color);
   const lines=pdf.splitTextToSize(clean(s),width) as string[];
   for(const line of lines){need(size*.43+1);pdf.text(line,indent,y);y+=size*.43+1;}
   y+=1.7;
 };
 const heading=(s:string)=>{need(12);text(s,12,"bold");};
 const max=report.categories.reduce((n,c)=>n+(c.maxPoints||0),0),score=points(report),complete=report.complete&&report.categories.every(c=>c.result?.status!=="insufficient_evidence");
 const knowledge=report.categories.filter(c=>c.domain==="Medical Knowledge"),communication=report.categories.filter(c=>c.domain==="Communication");
 const kn=knowledge.filter(c=>c.result?.status==="observed").length,com=score-kn;
 const band=score>=26?"Outstanding":score>=22?"Proficient":score>=16?"Developing":"Needs Improvement";
 pdf.setFillColor(...INK);pdf.rect(0,0,210,16,"F");pdf.setFillColor(...GOLD);pdf.rect(0,16,210,2,"F");pdf.setTextColor(255,255,255);pdf.setFontSize(10);pdf.setFont("helvetica","bold");pdf.text("CU ANSCHUTZ  |  SCHOOL OF MEDICINE  |  OME",L,10);
 heading("Medical Toxicology - Consultation Assessment");text(report.avatarName,12,"bold");
 text("Generated: "+new Date(report.generatedAt).toLocaleString(),8,"normal",GREY);
 text((complete?"Verified total: ":"Incomplete review - provisional verified points: ")+score+"/"+max+"   |   Medical knowledge: "+kn+"/8   |   Communication: "+com+"/20",10,"bold");
 if(complete)text("Performance: "+band,9,"bold");
 else text("One or more items remain unreviewed or insufficiently evidenced; do not treat the provisional point count as a final performance category.",9,"normal",GREY);
 text("Formative, AI-generated feedback. Every positive supporting quotation is checked against the session transcript. Human faculty should review clinical accuracy and transcription quality.",8,"normal",GREY);
 for(const [domain,group] of [["Medical Knowledge",knowledge],["Communication",communication]] as const){
  heading(domain+" ("+(domain==="Medical Knowledge"?"8":"20")+" points)");
  for(const c of group){need(26);pdf.setDrawColor(...GOLD);pdf.line(L,y-1,R,y-1);
    const status=c.result?.status||"not_reviewed",earned=status==="observed"?c.maxPoints:status==="partial"?1:status==="not_observed"?0:"-";
    text(c.title,9,"bold");text("Result: "+status.replaceAll("_"," ")+"  |  "+earned+"/"+c.maxPoints,8,"bold",GREY);
    if(c.result){text("Feedback: "+c.result.strength,8);text("Opportunity: "+c.result.improvement,8);for(const e of c.result.evidence){text("Evidence "+e.turnId+" ("+(e.role==="avatar"?"Dana":"learner")+"): \""+e.quote+"\"",8,"normal",INK,L+3,167);}text("Next time: "+c.result.nextStep,8);}
    else text("Not verified - no points assigned.",8,"normal",GREY);
  }
 }
 heading("Complete session transcript");
 for(const t of report.transcript){need(10);text(t.id+" - "+(t.role==="user"?"Learner":"Dana")+": "+t.text,8);}
 heading("Assessment limitations");
 for(const s of report.limitations)text("- "+s,8,"normal",GREY);
 const pages=pdf.getNumberOfPages();for(let i=1;i<=pages;i++){pdf.setPage(i);pdf.setFontSize(8);pdf.setTextColor(110);pdf.text("Medical Toxicology Phone Simulation  |  Dana 1 & Dana 2",L,291);pdf.text(String(i)+"/"+pages,R,291,{align:"right"});}
 pdf.save("Medical-Toxicology-"+report.scenarioId+"-Assessment.pdf");
}