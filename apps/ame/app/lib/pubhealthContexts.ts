import { AME_RUBRIC, type RatingAnchors } from "./ameRubric";
import { FACULTY_FORUM_ALL } from "./facultyForumAvatars";
export type ContextAssessmentCategory={id:string;title:string;lookFors:string[];ratingAnchors:RatingAnchors};
export type ContextClosingPrompt={id:string;prompt:string};
export type ContextAssessmentSpec={scenarioId:string;avatarName:string;projectTitle:string;roleSummary:string;evaluatorVoice:string;categories:ContextAssessmentCategory[];closingPrompts:ContextClosingPrompt[]};
export type LoadedContextAssessment=ContextAssessmentSpec&{evaluatorPrompt:string};
const categories:ContextAssessmentCategory[]=AME_RUBRIC;
const specs:Record<string,ContextAssessmentSpec>=Object.fromEntries([
  [
    "alex-involvement",
    {
      "scenarioId": "alex-involvement",
      "avatarName": "Alex Rivera",
      "projectTitle": "Academy of Medical Educators — Feedback Skills Practice",
      "roleSummary": "Alex is a second-year medical student who is friendly and confident, but often late, underprepared and misses lab follow-up.",
      "evaluatorVoice": "a skilled clinical educator",
      "categories": categories,
      "closingPrompts": []
    }
  ],
  [
    "morgan-introspection",
    {
      "scenarioId": "morgan-introspection",
      "avatarName": "Morgan Zhang",
      "projectTitle": "Academy of Medical Educators — Feedback Skills Practice",
      "roleSummary": "Morgan is a final-year medical student who defends their note format and rationalizes a difficult family interaction.",
      "evaluatorVoice": "a skilled clinical educator",
      "categories": categories,
      "closingPrompts": []
    }
  ],
  [
    "lina-integrity",
    {
      "scenarioId": "lina-integrity",
      "avatarName": "Lina Morales",
      "projectTitle": "Academy of Medical Educators — Feedback Skills Practice",
      "roleSummary": "Lina is a first-year intern who claimed a CT was normal though no scan occurred, following other documentation discrepancies.",
      "evaluatorVoice": "a skilled clinical educator",
      "categories": categories,
      "closingPrompts": []
    }
  ],
  [
    "chris-interaction",
    {
      "scenarioId": "chris-interaction",
      "avatarName": "Chris Okafor",
      "projectTitle": "Academy of Medical Educators — Feedback Skills Practice",
      "roleSummary": "Chris is a third-year student who diagnosed correctly but missed emotional cues, used closed questions and medical jargon.",
      "evaluatorVoice": "a skilled clinical educator",
      "categories": categories,
      "closingPrompts": []
    }
  ]
]);
for (const avatar of FACULTY_FORUM_ALL) {
  specs[avatar.id] = {
    scenarioId: avatar.id,
    avatarName: avatar.name,
    projectTitle: "Faculty Forum — Feedback Skills Practice — " + (avatar.id.endsWith("-voice-only") ? "VOI" : "Live Avatar"),
    roleSummary: avatar.scenario,
    evaluatorVoice: "a skilled faculty educator",
    categories,
    closingPrompts: [],
  };
}
export function getContextAssessment(id:string):LoadedContextAssessment|undefined {const s=specs[id];return s?{...s,evaluatorPrompt:"Evaluate the faculty educator using the original nine AME Feedback Delivery categories and their exact rating anchors. Scores: 1 Not Done; 2 Attempted but room for improvement; 3 Successfully done. Only actual educator speech counts. Quote exact faculty statements. This is formative coaching."}:undefined;}
