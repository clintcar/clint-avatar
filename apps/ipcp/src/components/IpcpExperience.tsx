"use client";

import { useState } from "react";
import { SCENARIO_ID, ARIEL_ID, SAM_ID } from "../../app/lib/rubric";
import { IpcpAvatarSection } from "./IpcpAvatarSession";

export function IpcpExperience() {
  const [selected, setSelected] = useState("sal");
  const showPatient = selected === "sal";
  const [handoffActive, setHandoffActive] = useState(false);

  return (
    <>
      <header className="border-b-[6px] border-[#cfb87c] bg-[#171717] text-white">
        <div className="chwe-shell py-11 sm:py-14">
          <p className="text-xs font-bold uppercase tracking-widest text-[#cfb87c]">
            CU Anschutz Medical Campus
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">
            Interprofessional SBAR Handoff
          </h1>
          <p className="mt-4 max-w-2xl text-base text-white/85">
            Practice interprofessional handoffs across physical therapy, medicine and nursing at DAWN Clinic.
          </p>
        </div>
      </header>
      <div className="chwe-shell space-y-7 py-8 sm:py-10">
        <div className="flex flex-wrap gap-2" aria-label="Choose practice or patient reference">
          {[{id:"sal",label:"Sal · Patient Reference"},{id:SCENARIO_ID,label:"Dr. Williams · PT → MD"},{id:ARIEL_ID,label:"Ariel Santos · MD → RN"},{id:SAM_ID,label:"Sam Barrett · RN → PT"}].map(option => (
            <button key={option.id} type="button" onClick={() => setSelected(option.id)} disabled={handoffActive && selected !== option.id} aria-pressed={selected === option.id} className="rounded border border-chwe-line px-4 py-2 text-sm font-bold aria-pressed:bg-[#171717] aria-pressed:text-white disabled:cursor-not-allowed disabled:opacity-55">{option.label}</button>
          ))}
        </div>
        {[{id:SCENARIO_ID,title:"IPCP Module 2 · Part 1",name:"Meet Dr. Sherly Williams",intro:"You are the physical therapist calling from Sal Rodriguez’s home. Sal has experienced elevated blood pressure, headaches and dizziness during upright activities. Give Dr. Williams a concise I-SBAR handoff and confirm the next steps."},
          {id:ARIEL_ID,title:"IPCP Module 2 · Part 2",name:"Meet Ariel Santos, RN",intro:"You are the physician calling your RN colleague after Sal’s next-day telehealth visit. Communicate your clinical findings, planned treatment changes and nursing follow-up in a concise I-SBAR handoff."},
          {id:SAM_ID,title:"IPCP Module 2 · Part 3",name:"Meet Sam Barrett, DPT",intro:"You are the registered nurse calling your physical therapy colleague after Sal’s follow-up home visit. Communicate the clinical course, reassessment and recommendations in a concise I-SBAR handoff."}].map(clinician => (
          <div key={clinician.id} hidden={selected !== clinician.id}>
            <IpcpAvatarSection scenarioId={clinician.id} title={clinician.title} name={clinician.name} kicker="Handoff practice" intro={clinician.intro} onActiveChange={setHandoffActive}/>
          </div>
        ))}
        {showPatient && (
          <section aria-labelledby="patient-title" className="rounded border border-chwe-line p-5">
            <h2 id="patient-title" className="text-xl font-bold">Meet Sal Rodriguez</h2>
            <p className="mb-4 mt-2 text-sm text-chwe-muted">Explore Sal’s experience and communication needs before practicing the clinician handoff. Select the handoff appropriate to your profession for the formative assessment.</p>
            <iframe
              src="https://embed.liveavatar.com/v1/2d92c830-e99b-46e3-8c64-08de3358b0a0?orientation=horizontal"
              title="Sal Rodriguez LiveAvatar patient reference"
              allow="microphone; fullscreen"
              allowFullScreen
              className="aspect-video w-full max-w-4xl rounded bg-[#171717]"
            />
          </section>
        )}
      </div>
    </>
  );
}
