import { FACULTY_FORUM_AVATARS } from "../../app/lib/facultyForumAvatars";
import { AMEAvatarSection } from "./PubHealthAvatarSession";

export function FacultyForumExperience({voiceOnly = false}: {voiceOnly?: boolean}) {
  return (
    <div className="ame-shell py-9">
      <section className="mb-[30px] max-w-[880px]" aria-labelledby="forum-heading">
        <h2 id="forum-heading" className="mb-2.5 text-[29px] font-bold leading-tight">Faculty Forum — Feedback Conversations</h2>
        <p className="text-[#444] mb-3">Practice providing professional feedback in five workplace scenarios. Review each case and select <strong>Start Conversation</strong> to begin.</p>
        <p className="mb-3 text-sm text-[#555]">Please begin each conversation by introducing yourself using your first and last name (for example, “My name is Jane Smith”). Your name, conversation transcript and formative assessment results may be reviewed by authorized Faculty Forum administrators for educational improvement. Please do not share real patient information or other confidential details.</p>
        <p className="text-sm font-semibold">{voiceOnly ? "Voice-only interaction" : "Live avatar interaction"}</p>
      </section>
      <div className="flex flex-col gap-[30px]">
        {FACULTY_FORUM_AVATARS.map(avatar => (
          <AMEAvatarSection key={avatar.id} scenarioId={avatar.id + (voiceOnly ? "-voice-only" : "")} title={avatar.title} name={avatar.name} kicker={avatar.kicker} avatarId={avatar.avatarId} contextId={avatar.contextId} previewImage={avatar.previewImage} voiceOnly={voiceOnly}>
            <div className="mx-6 mt-5 space-y-3 max-[680px]:mx-4"><p><strong>Scenario:</strong> {avatar.scenario}</p></div>
          </AMEAvatarSection>
        ))}
      </div>
    </div>
  );
}
