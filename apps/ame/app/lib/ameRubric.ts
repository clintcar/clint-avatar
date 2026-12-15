// Original Feedback Delivery rubric supplied by course faculty, 2026-12-15.
// Shared by original AME and Faculty Forum, including both modalities.
export const AME_RUBRIC_VERSION="feedback-delivery-original-2026-12-15";
export type RatingAnchors=Record<1|2|3,string>;
export const AME_RATING_SCALE={1:"Not Done",2:"Attempted but room for improvement",3:"Successfully done"} as const;
export const AME_RUBRIC: {id:string;title:string;ratingAnchors:RatingAnchors;lookFors:string[]}[]=[
  {
    "id": "learner-reflection",
    "title": "Offers the learner an opportunity to reflect before feedback",
    "ratingAnchors": {
      "1": "No opportunity for reflection",
      "2": "Asked but not allowed to reflect (e.g., “On a scale of 1–10, how do you think you did?”)",
      "3": "Reflection and discussion encouraged (e.g., “What could you have done to make it better?”)"
    },
    "lookFors": ["Apply the three original rating anchors."]
  },
  {
    "id": "respect",
    "title": "Respectful manner",
    "ratingAnchors": {
      "1": "Threatening, judgmental, or belittling tone",
      "2": "Non-threatening but judgmental/inappropriate environment",
      "3": "Respectful, culturally sensitive, adapts tone and non-verbal language"
    },
    "lookFors": ["Apply the three original rating anchors."]
  },
  {
    "id": "communication-style",
    "title": "Appropriate communication style",
    "ratingAnchors": {
      "1": "Message not understood",
      "2": "Generally appropriate, but some gaps",
      "3": "Involves trainee, adapts style as required"
    },
    "lookFors": ["Apply the three original rating anchors."]
  },
  {
    "id": "specific-behavior",
    "title": "Focus on specific behavior",
    "ratingAnchors": {
      "1": "Only general statements (e.g., “You did great!”)",
      "2": "Modifiable behavior noted but feedback limited (e.g., “You should position yourself differently”)",
      "3": "Specific behavior identified with actionable feedback (e.g., “When auscultating, have the patient lean forward and exhale”)"
    },
    "lookFors": ["Apply the three original rating anchors."]
  },
  {
    "id": "constructive",
    "title": "Constructive feedback",
    "ratingAnchors": {
      "1": "No suggestions (e.g., “Your technique was awful”)",
      "2": "Issue raised with limited suggestions (e.g., “You looked uncomfortable examining that knee”)",
      "3": "Clear issue with constructive solution (e.g., “You may be more comfortable if you position yourself this way”)"
    },
    "lookFors": ["Apply the three original rating anchors."]
  },
  {
    "id": "action-plan",
    "title": "Ends with an action plan",
    "ratingAnchors": {
      "1": "No follow-up or reevaluation (e.g., “Great job!”)",
      "2": "Broad but non-specific plan (e.g., “Read more around your cases”)",
      "3": "Clear, specific plan (e.g., “Read this article, and I’ll watch you next time”)"
    },
    "lookFors": ["Apply the three original rating anchors."]
  },
  {
    "id": "manageable-points",
    "title": "Limited to manageable points",
    "ratingAnchors": {
      "1": "None or too many",
      "2": "Attempted to limit but unfocused",
      "3": "2–3 points appropriate for training level"
    },
    "lookFors": ["Apply the three original rating anchors."]
  },
  {
    "id": "appropriate-time",
    "title": "Appropriate time allotted",
    "ratingAnchors": {
      "1": "Rushed or too long",
      "2": "Adequate but uneven",
      "3": "All issues addressed with appropriate timing"
    },
    "lookFors": ["Apply the three original rating anchors."]
  },
  {
    "id": "verify-understanding",
    "title": "Verification of understanding",
    "ratingAnchors": {
      "1": "No verification",
      "2": "Verifies but doesn’t clarify (e.g., “Clear? Great!”)",
      "3": "Verifies and clarifies (e.g., “Can you summarize it for me?”)"
    },
    "lookFors": ["Apply the three original rating anchors."]
  }
];
export function amePerformanceBand(total:number):string{
  return total>=24?"Excellent feedback delivery":total>=18?"Competent but with areas to refine":total>=12?"Needs improvement":"Major gaps, significant improvement needed";
}
export const AME_SCORING_GUIDANCE=`Use the exact category-specific rating anchors as the authoritative scoring rules. Generic descriptions, earlier look-fors, scenario personalities and roleplay reactions never override these anchors. Use the highest rating actually supported by the conversation, not the presence of every desirable generic coaching behavior. In strength and improvement explain why the selected anchor fits and, where relevant, what distinguishes it from the adjacent rating. Claims must be supported by actual participant speech and its surrounding exchange; quote examples in the rubric are illustrative, never evidence. Do not demand the example wording or an explicit checklist phrase. For score 1, the target criterion was not successfully attempted according to its original anchor; this may be an observed ineffective behavior, not simply silence. Use improvementEvidence for observed ineffective speech. The status not_observed means the target behavior was not demonstrated, not that no behavior occurred. If text genuinely cannot establish a rating, label insufficient_evidence and score 1 provisionally under the existing reporting convention; explain the uncertainty explicitly rather than claiming a demonstrated failure. Nonverbal language, environment and vocal tone cannot be determined from text alone. Do not invent them or automatically penalize their absence; explain limits and assess the observable wording and exchange. For constructive feedback, distinguish no suggestions from limited suggestions and a clear issue with a constructive solution. For manageable points, use the original 2–3-point anchor and consider the substance, not whether the participant explicitly numbered the themes. For appropriate time assess the entire exchange; asking if it is a good time is relevant but not sufficient by itself for a 3, and not required for a 3. For verification of understanding, an explicit brief check without clarification can earn 2; restatement or meaningful clarification supports 3. These are interpretations of the original anchors, not additional criteria.`;
