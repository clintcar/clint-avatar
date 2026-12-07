"use client";

const HANDOFF_PROMPTS = [
  "Hello, Dr. Williams. This is [your name], the physical therapist calling from Sal Rodriguez’s home.",
  "I’m calling about a change I observed during today’s visit.",
  "Could we confirm who will take each next step and when?",
  "Let me repeat the plan back to make sure I have it right.",
];

export function ConversationPrompts({ scenarioId }: {scenarioId?:string}) {
  const prompts = scenarioId === "ariel-sbar" ? ["Hello, Ariel. This is [your name], the physician calling about Sal Rodriguez.","I’m calling with an update following his telehealth visit.",...HANDOFF_PROMPTS.slice(2)] : scenarioId === "sam-sbar" ? ["Hello, Sam. This is [your name], the registered nurse calling about Sal Rodriguez.","I’m calling with an update following his home reassessment.",...HANDOFF_PROMPTS.slice(2)] : HANDOFF_PROMPTS;
  return (
    <details className="group border-t border-chwe-line bg-white text-chwe-ink">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold hover:bg-chwe-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-chwe-blue [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <svg
            className="h-5 w-5 shrink-0 text-chwe-blue"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
          Not sure what to say?
        </span>
        <svg
          className="h-4 w-4 shrink-0 text-chwe-muted transition-transform group-open:rotate-180"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <div className="border-t border-chwe-line bg-chwe-soft px-4 py-3">
        <p className="mb-2 text-xs text-chwe-muted">
          Try one of these conversation starters, or use your own words.
        </p>
        <ul className="space-y-2">
          {prompts.map((prompt) => (
            <li
              key={prompt}
              className="rounded-[4px] border border-chwe-line bg-white px-3 py-2 text-sm leading-relaxed"
            >
              “{prompt}”
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
