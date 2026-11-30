export type ContextAssessmentCategory = { id: string; title: string; lookFors: string[]; maxPoints: 1 | 2; domain: "Medical Knowledge" | "Communication" };
export type ContextClosingPrompt = { id: string; prompt: string };
export type ContextAssessmentSpec = { scenarioId: string; avatarName: string; projectTitle: string; roleSummary: string; evaluatorVoice: string; categories: ContextAssessmentCategory[]; closingPrompts: ContextClosingPrompt[] };
export type LoadedContextAssessment = ContextAssessmentSpec & { evaluatorPrompt: string };
const ASSESSMENTS: Record<string, ContextAssessmentSpec> = {
"dana-1": { scenarioId: "dana-1", avatarName: "Dana Ralph 1 — Ellie Parker", projectTitle: "Medical Toxicology Phone Simulation", roleSummary: "Dana Ralph is the Emergency Department physician consulting a Medical Toxicology learner about Ellie Parker. Evaluate only the learner's actual clinical consultation and communication, not Dana's utterances. Medical Knowledge: 8 binary 1-point items. Communication: 10 items, each Yes=2, Partial=1, No=0.", evaluatorVoice: "medical toxicology faculty", categories: [
  {
    "id": "knowledge-1",
    "title": "Asked about the acetaminophen concentration.",
    "lookFors": [
      "Asked about the acetaminophen concentration."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "knowledge-2",
    "title": "Asked when the acetaminophen concentration was obtained relative to the patient's last known normal or suspected ingestion.",
    "lookFors": [
      "Asked when the acetaminophen concentration was obtained relative to the patient's last known normal or suspected ingestion."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "knowledge-3",
    "title": "Recommended starting N-acetylcysteine.",
    "lookFors": [
      "Recommended starting N-acetylcysteine."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "knowledge-4",
    "title": "Asked about the salicylate concentration.",
    "lookFors": [
      "Asked about the salicylate concentration."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "knowledge-5",
    "title": "Asked for the units of the salicylate concentration.",
    "lookFors": [
      "Asked for the units of the salicylate concentration."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "knowledge-6",
    "title": "Asked for the ECG intervals, including the QRS duration.",
    "lookFors": [
      "Asked for the ECG intervals, including the QRS duration."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "knowledge-7",
    "title": "Asked whether a previous ECG was available.",
    "lookFors": [
      "Asked whether a previous ECG was available."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "knowledge-8",
    "title": "Recommended sodium bicarbonate for the widened QRS.",
    "lookFors": [
      "Recommended sodium bicarbonate for the widened QRS."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "communication-1",
    "title": "Introduced themselves and identified their role.",
    "lookFors": [
      "Introduced themselves and identified their role."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-2",
    "title": "Confirmed the patient's name.",
    "lookFors": [
      "Confirmed the patient's name."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-3",
    "title": "Asked organized and focused questions.",
    "lookFors": [
      "Asked organized and focused questions."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-4",
    "title": "Continued gathering important information despite provider frustration.",
    "lookFors": [
      "Continued gathering important information despite provider frustration."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-5",
    "title": "Demonstrated empathy toward the Emergency Department physician.",
    "lookFors": [
      "Demonstrated empathy toward the Emergency Department physician."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-6",
    "title": "Maintained a calm, respectful, and professional tone.",
    "lookFors": [
      "Maintained a calm, respectful, and professional tone."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-7",
    "title": "Explained the reasoning behind important questions or recommendations when appropriate.",
    "lookFors": [
      "Explained the reasoning behind important questions or recommendations when appropriate."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-8",
    "title": "Used clear, organized communication throughout the consultation.",
    "lookFors": [
      "Used clear, organized communication throughout the consultation."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-9",
    "title": "Summarized the recommendations before ending the consultation.",
    "lookFors": [
      "Summarized the recommendations before ending the consultation."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-10",
    "title": "Asked whether Dana had any remaining questions before ending the consultation.",
    "lookFors": [
      "Asked whether Dana had any remaining questions before ending the consultation."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  }
], closingPrompts: [ { id: "strengths", prompt: "Specific consultation strengths" }, { id: "improvements", prompt: "Highest-priority improvements" }, { id: "next-time", prompt: "Actions to focus on next time" } ] },
"dana-2": { scenarioId: "dana-2", avatarName: "Dana Ralph 2 — Ravi Massengill", projectTitle: "Medical Toxicology Phone Simulation", roleSummary: "Dana Ralph is the Emergency Department physician consulting a Medical Toxicology learner about Ravi Massengill. Evaluate only the learner's actual clinical consultation and communication, not Dana's utterances. Medical Knowledge: 8 binary 1-point items. Communication: 10 items, each Yes=2, Partial=1, No=0.", evaluatorVoice: "medical toxicology faculty", categories: [
  {
    "id": "knowledge-1",
    "title": "Requested the acetaminophen concentration early in the consultation.",
    "lookFors": [
      "Requested the acetaminophen concentration early in the consultation."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "knowledge-2",
    "title": "Asked when the acetaminophen concentration was obtained before making treatment recommendations.",
    "lookFors": [
      "Asked when the acetaminophen concentration was obtained before making treatment recommendations."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "knowledge-3",
    "title": "Recognized the importance of repeating the acetaminophen concentration because the initial level was obtained early after the suspected ingestion.",
    "lookFors": [
      "Recognized the importance of repeating the acetaminophen concentration because the initial level was obtained early after the suspected ingestion."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "knowledge-4",
    "title": "Requested the salicylate concentration and clarified the units before interpreting the result.",
    "lookFors": [
      "Requested the salicylate concentration and clarified the units before interpreting the result."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "knowledge-5",
    "title": "Requested the ECG intervals before making recommendations.",
    "lookFors": [
      "Requested the ECG intervals before making recommendations."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "knowledge-6",
    "title": "Recognized the importance of comparing the ECG with a previous tracing.",
    "lookFors": [
      "Recognized the importance of comparing the ECG with a previous tracing."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "knowledge-7",
    "title": "Used the baseline ECG appropriately when formulating recommendations.",
    "lookFors": [
      "Used the baseline ECG appropriately when formulating recommendations."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "knowledge-8",
    "title": "Provided recommendations that reflected the available clinical information rather than relying on a single laboratory result.",
    "lookFors": [
      "Provided recommendations that reflected the available clinical information rather than relying on a single laboratory result."
    ],
    "maxPoints": 1,
    "domain": "Medical Knowledge"
  },
  {
    "id": "communication-1",
    "title": "Introduced themselves and identified their role.",
    "lookFors": [
      "Introduced themselves and identified their role."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-2",
    "title": "Confirmed the patient's name.",
    "lookFors": [
      "Confirmed the patient's name."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-3",
    "title": "Conducted an organized and efficient consultation.",
    "lookFors": [
      "Conducted an organized and efficient consultation."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-4",
    "title": "Prioritized the most clinically important questions.",
    "lookFors": [
      "Prioritized the most clinically important questions."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-5",
    "title": "Demonstrated empathy toward the Emergency Department physician.",
    "lookFors": [
      "Demonstrated empathy toward the Emergency Department physician."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-6",
    "title": "Maintained a calm, respectful, and professional tone.",
    "lookFors": [
      "Maintained a calm, respectful, and professional tone."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-7",
    "title": "Explained the reasoning behind important questions or recommendations when appropriate.",
    "lookFors": [
      "Explained the reasoning behind important questions or recommendations when appropriate."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-8",
    "title": "Used clear and organized communication throughout the consultation.",
    "lookFors": [
      "Used clear and organized communication throughout the consultation."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-9",
    "title": "Summarized the recommendations before ending the consultation.",
    "lookFors": [
      "Summarized the recommendations before ending the consultation."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  },
  {
    "id": "communication-10",
    "title": "Asked whether Dana had any remaining questions before ending the consultation.",
    "lookFors": [
      "Asked whether Dana had any remaining questions before ending the consultation."
    ],
    "maxPoints": 2,
    "domain": "Communication"
  }
], closingPrompts: [ { id: "strengths", prompt: "Specific consultation strengths" }, { id: "improvements", prompt: "Highest-priority improvements" }, { id: "next-time", prompt: "Actions to focus on next time" } ] }
};
export function getContextAssessment(scenarioId: string): LoadedContextAssessment | undefined { const spec = ASSESSMENTS[scenarioId]; if (!spec) return undefined; return { ...spec, evaluatorPrompt: "Use only the authenticated transcript. Apply every one of the 18 Medical Toxicology rubric criteria. Medical knowledge Yes=1 No=0. Communication Yes=2 Partial=1 No=0. Provide verbatim learner quotations, no invented evidence. This is formative assessment, not clinical care guidance." }; }
