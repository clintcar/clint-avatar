"use client";
import { PUBHEALTH_AVATARS } from "../../app/lib/pubhealthAvatars";
import { PubHealthAvatarSection } from "./PubHealthAvatarSession";
const SURVEY="https://redcap.ucdenver.edu/surveys/?s=ECDEHPF4FFTAW3D9";

export function PubHealthExperience(){
 return <div>
  <section className="bg-[#171717] text-white border-b-[6px] border-b-[#cfb87c]">
   <div className="chwe-shell py-12 max-[700px]:py-9">
    <p className="m-0 mb-3 text-xs font-bold uppercase tracking-[0.16em] text-[#cfb87c]">CU Anschutz · Office of Medical Education · Live AI Avatar Simulation</p>
    <h1 className="m-0 mb-4 text-[clamp(2rem,4vw,3rem)] font-bold tracking-[-.025em] leading-tight">Medical Toxicology Phone Simulation</h1>
    <p className="m-0 max-w-[54rem] text-lg leading-relaxed text-white/85">Two simulated emergency department consultations with Dana Ralph. Practice gathering essential clinical information and communicating recommendations, then receive an evidence-based assessment of each conversation.</p>
    <div className="mt-6 flex flex-wrap gap-3 text-sm font-semibold">
     <a href="#dana-1" className="rounded bg-[#cfb87c] px-5 py-2.5 text-[#171717] no-underline hover:bg-[#e1cda0]">Begin with Dana 1</a>
     <a href="#instructions" className="rounded border border-[#cfb87c]/70 px-5 py-2.5 text-white no-underline hover:bg-white/10">How it works</a>
    </div>
   </div>
  </section>
  <div className="chwe-shell py-10 pb-16 max-[700px]:py-7">
   <section id="instructions" className="mb-12 bg-[#f8f6f0] border-l-[5px] border-[#cfb87c] p-6">
    <h2 className="m-0 mb-3 text-xl font-bold">Your two-stage learning experience</h2>
    <ol className="m-0 list-decimal space-y-2 pl-5 text-[0.97rem]">
     <li><strong>Complete Dana 1</strong> with Ellie Parker. Introduce yourself as the consulting toxicologist and lead the telephone consultation.</li>
     <li><strong>End Conversation</strong> when finished, then select <strong>Generate Assessment</strong> separately. Review the 28-point rubric, transcript-confirmed quotations, and download your PDF.</li>
     <li><strong>Complete Dana 2</strong> with Ravi Massengill. This advanced case uses a separate transcript and its own 28-point assessment and PDF.</li>
     <li><strong>Complete the post-simulation survey</strong> after both stages. Your PDF files should be downloaded before you leave this page.</li>
    </ol>
    <p className="mt-4 mb-0 text-sm text-[#555]">The roleplay and assessment are deliberately separate. The assessment does not award points for questions or clinical recommendations you did not actually make. AI-generated clinical assessments are formative and should be reviewed by faculty.</p>
   </section>
   <div className="space-y-14">
    {PUBHEALTH_AVATARS.map((a,i)=><section key={a.id} id={a.id} className="scroll-mt-6">
      <div className="mb-5 flex flex-wrap justify-between items-end gap-3">
       <div><div className="text-xs font-bold tracking-[.14em] uppercase text-[#7f631e]">{a.kicker}</div><h2 className="m-0 mt-1 text-2xl font-bold text-[#171717]">{a.name}</h2></div>
       <span className="text-sm font-semibold text-[#555]">{i===0?"Foundational":"Advanced"} consultation · 28-point assessment</span>
      </div>
      <PubHealthAvatarSection scenarioId={a.id} title={a.title} name={a.name} kicker="" intro={a.intro} avatarId={a.avatarId} contextId={a.contextId} previewImage={a.previewImage}/>
      {i===0&&<div className="mt-6 flex justify-end"><a href="#dana-2" className="inline-block rounded bg-[#191919] px-6 py-3 font-bold text-white no-underline hover:bg-[#333]">Continue to Dana 2 →</a></div>}
    </section>)}
   </div>
   <section className="mt-14 border-t-[5px] border-[#cfb87c] bg-[#f8f6f0] px-6 py-8" aria-label="Post-simulation survey">
    <p className="mb-2 text-xs font-bold uppercase tracking-[.13em] text-[#7f631e]">Final step · After Dana 2</p>
    <h2 className="m-0 mb-2 text-2xl font-bold">Complete the post-simulation survey</h2>
    <p className="m-0 mb-5 max-w-[54rem]">Thank you for completing both medical toxicology consultations. Review and download your individual assessment PDFs, then complete the existing REDCap survey.</p>
    <a className="inline-block rounded bg-[#191919] px-6 py-3 font-bold text-white no-underline hover:bg-[#333]" href={SURVEY} target="_blank" rel="noopener noreferrer">Open REDCap Post-Survey ↗</a>
   </section>
  </div>
 </div>;
}
