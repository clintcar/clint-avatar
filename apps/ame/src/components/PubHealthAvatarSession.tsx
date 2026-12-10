"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  LiveAvatarContextProvider,
  useSession,
  useTextChat,
  useVoiceChat,
} from "../liveavatar";
import { SessionState, ConnectionQuality } from "@heygen/liveavatar-web-sdk";
import { Button } from "./ui/Button";
import { ClinicalDashboard, TranscriptPanel } from "./ClinicalDashboard";
import { ConversationPrompts } from "./ConversationPrompts";
import { SpokenFeedbackVideo } from "./SpokenFeedbackVideo";
import type { VerifiedReport } from "../lib/verifiedAssessment";
import { LoadingIcon, FullscreenIcon } from "./ui/Icons";
import { LANGUAGE } from "../../app/api/secrets";
import type { LiveAvatarSessionMessage } from "../liveavatar/types";

function PhoneCallIcon({active = false}: {active?: boolean}) {
  return (
    <div className={`mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border-2 border-ame-gold bg-white/10 ${active ? "animate-pulse" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-10 w-10 text-white"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
    </div>
  );
}

type SessionConfig = {
  scenarioId: string;
  avatarId: string;
  contextId: string;
};

const AMEAvatarSessionInner: React.FC<{
  onSessionEnded: (review?: boolean) => void;
  title: string;
  scenarioId: string;
  voiceOnly?: boolean;
  onMessagesChange?: (messages: LiveAvatarSessionMessage[]) => void;
}> = ({ onSessionEnded, title, scenarioId, onMessagesChange, voiceOnly = false }) => {
  const [message, setMessage] = useState("");
  const [isVoiceChatMode, setIsVoiceChatMode] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const reviewRequested = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const {
    sessionState,
    isStreamReady,
    startSession,
    stopSession,
    connectionQuality,
    attachElement,
  } = useSession();
  const {
    isAvatarTalking,
    isUserTalking,
    isMuted,
    isActive,
    isLoading,
    start,
    stop,
    mute,
    unmute,
  } = useVoiceChat();
  const { sendMessage } = useTextChat("FULL");

  useEffect(() => {
    if (sessionState === SessionState.DISCONNECTED) {
      onSessionEnded(reviewRequested.current);
    }
  }, [sessionState, onSessionEnded]);

  useEffect(() => {
    if (
      isStreamReady &&
      videoRef.current &&
      (sessionState === SessionState.CONNECTED ||
        sessionState === SessionState.CONNECTING)
    ) {
      attachElement(videoRef.current);
      videoRef.current.muted = false;
      videoRef.current.play().catch((err) => {
        console.error("Video play error:", err);
      });
    }
  }, [attachElement, isStreamReady, sessionState]);

  useEffect(() => {
    if (hasStarted || sessionState !== SessionState.INACTIVE) {
      return;
    }

    const boot = async () => {
      setHasStarted(true);
      await startSession();
      await start();
    };

    void boot();
  }, [hasStarted, sessionState, start, startSession]);

  const handleStopChat = useCallback(async () => {
    reviewRequested.current = false;
    if (isActive) {
      stop();
    }
    await stopSession();
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch (err) {
        console.error("Failed to exit fullscreen:", err);
      }
    }
    onSessionEnded(false);
  }, [isActive, onSessionEnded, stop, stopSession]);

  const handleSendMessage = useCallback(() => {
    if (message.trim() === "") {
      return;
    }
    sendMessage(message);
    setMessage("");
  }, [message, sendMessage]);

  const isConnected = sessionState === SessionState.CONNECTED;
  const isConnecting = sessionState === SessionState.CONNECTING;
  const shouldShowVideo = isConnected || isConnecting;

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen?.();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error("Fullscreen toggle failed", err);
    }
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(260px,0.85fr)] gap-4 p-[18px] bg-white items-start">
      <div className="flex flex-col min-w-0 overflow-hidden rounded-[4px] border border-ame-line bg-ame-black shadow-ame">
        <div
          ref={containerRef}
          className="relative w-full aspect-video overflow-hidden flex items-center justify-center bg-ame-black"
        >
          {shouldShowVideo ? (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted={false}
                className={voiceOnly ? "absolute w-px h-px opacity-0 pointer-events-none" : "w-full h-full object-contain"}
              />
              {voiceOnly && <div className="text-white text-center" role="status"><PhoneCallIcon active={isAvatarTalking}/><div className="text-xl font-semibold">VOI conversation</div><div className="mt-2 text-sm">{isConnecting ? "Connecting..." : isAvatarTalking ? "Speaking" : "Listening"}</div></div>}
              {isConnecting && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <LoadingIcon size={32} />
                </div>
              )}
              {connectionQuality !== ConnectionQuality.UNKNOWN &&
                isConnected && (
                  <div className="absolute top-3 left-3 bg-black/75 text-white rounded-lg px-2 py-1 text-xs">
                    {connectionQuality}
                  </div>
                )}
              {isConnected && (
                <button
                  aria-label="Toggle Full Screen"
                  onClick={toggleFullscreen}
                  className="absolute bottom-3 right-3 bg-black/70 text-white p-2 rounded-[3px] hover:bg-black/85"
                >
                  <FullscreenIcon size={18} />
                </button>
              )}
              {isConnected && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2">
                  <div className="bg-black/75 text-white px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-2">
                    <div
                      className={`w-2.5 h-2.5 rounded-full ${
                        isAvatarTalking
                          ? "bg-red-500 animate-pulse"
                          : "bg-green-500"
                      }`}
                    />
                    {isAvatarTalking ? "Speaking" : "Listening"}
                  </div>
                  {isVoiceChatMode && isActive && (
                    <Button
                      className="!p-2 relative"
                      aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
                      aria-pressed={isMuted}
                      disabled={isLoading}
                      onClick={() => {
                        if (isMuted) {
                          unmute();
                        } else {
                          mute();
                        }
                      }}
                    >
                      <div
                        className={`absolute inset-0 rounded-[3px] border-2 border-ame-gold ${
                          isUserTalking ? "animate-ping" : ""
                        }`}
                      />
                      {isLoading ? (
                        <LoadingIcon className="animate-spin !text-[#CFB87C]" size={18} />
                      ) : (
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#CFB87C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          {isMuted ? (
                            <>
                              <path d="M2 2l20 20M9 9v3a3 3 0 0 0 5.1 2.1M9 5a3 3 0 0 1 6 0v4M5 10v2a7 7 0 0 0 12 4.9M19 12v-2M12 19v3M8 22h8" />
                            </>
                          ) : (
                            <>
                              <rect x="9" y="2" width="6" height="12" rx="3" />
                              <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" />
                            </>
                          )}
                        </svg>
                      )}
                    </Button>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
              <LoadingIcon size={32} />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3 items-center px-4 py-3.5 bg-ame-panel border-t border-ame-line">
          {(isConnected || isConnecting) && (
            <Button
              onClick={handleStopChat}
              className="bg-[#a33a32] hover:bg-[#862e28] focus:bg-[#862e28] text-white text-sm"
            >
              End Conversation
            </Button>
          )}
          {isConnected && (
            <>
              {!scenarioId.startsWith("faculty-forum-") && (
              <div className="flex flex-row gap-2 items-center">
                <button
                  type="button"
                  className={`px-3 py-1.5 rounded-[3px] text-xs font-bold ${
                    isVoiceChatMode
                      ? "bg-ame-charcoal text-white"
                      : "bg-white text-ame-ink border border-ame-line"
                  }`}
                  onClick={() => {
                    setIsVoiceChatMode(true);
                    if (!isActive) {
                      void start();
                    }
                  }}
                  disabled={isLoading}
                >
                  Voice Chat
                </button>
                <button
                  type="button"
                  className={`px-3 py-1.5 rounded-[3px] text-xs font-bold ${
                    !isVoiceChatMode
                      ? "bg-ame-charcoal text-white"
                      : "bg-white text-ame-ink border border-ame-line"
                  }`}
                  onClick={() => {
                    setIsVoiceChatMode(false);
                    if (isActive) {
                      stop();
                    }
                  }}
                  disabled={isLoading}
                >
                  Text Chat
                </button>
              </div>
              )}
              {!scenarioId.startsWith("faculty-forum-") && !isVoiceChatMode && (
                <div className="flex flex-row gap-2 items-end w-full">
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleSendMessage();
                      }
                    }}
                    className="flex-1 bg-white text-ame-ink px-3 py-2 rounded-[3px] text-sm border border-ame-line"
                    placeholder="Type a message..."
                  />
                  <Button className="!p-2 text-sm" onClick={handleSendMessage}>
                    Send
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
        <ConversationPrompts scenarioId={scenarioId} />
      </div>
      <ClinicalDashboard
        compact
        title={title}
        scenarioId={scenarioId}
        onMessagesChange={onMessagesChange}
      />
    </div>
  );
};

export const AMEAvatarSession: React.FC<{
  sessionAccessToken: string;
  onSessionEnded: (review?: boolean) => void;
  title: string;
  scenarioId: string;
  voiceOnly?: boolean;
  onMessagesChange?: (messages: LiveAvatarSessionMessage[]) => void;
}> = ({
  sessionAccessToken,
  onSessionEnded,
  title,
  scenarioId,
  onMessagesChange,
  voiceOnly = false,
}) => {
  return (
    <LiveAvatarContextProvider sessionAccessToken={sessionAccessToken}>
      <AMEAvatarSessionInner
        onSessionEnded={onSessionEnded}
        title={title}
        scenarioId={scenarioId}
        onMessagesChange={onMessagesChange}
        voiceOnly={voiceOnly}
      />
    </LiveAvatarContextProvider>
  );
};

async function fetchSessionToken(config: SessionConfig) {
  const res = await fetch("/api/start-session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      scenario_id: config.scenarioId,
      avatar_id: config.avatarId,
      context_id: config.contextId,
      language: LANGUAGE || "en",
    }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Failed to start session");
  }

  const { session_token, session_id } = await res.json();
  return {token:session_token as string,sessionId:session_id as string};
}

export function AMEAvatarSection({
  scenarioId,
  title,
  name,
  kicker,
  children,
  avatarId,
  contextId,
  previewImage,
  voiceOnly = false,
}: {
  scenarioId: string;
  title: string;
  name: string;
  kicker: string;
  children: React.ReactNode;
  avatarId: string;
  contextId: string;
  previewImage: string;
  voiceOnly?: boolean;
}) {
  const [sessionToken, setSessionToken] = useState("");
  const activeSessionId = useRef<string>("");
  const [reviewTrigger, setReviewTrigger] = useState(0);
  const [spokenReport, setSpokenReport] = useState<VerifiedReport | null>(null);
  const [spokenRequested, setSpokenRequested] = useState(false);
  const reviewRequested = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [savedMessages, setSavedMessages] = useState<
    LiveAvatarSessionMessage[]
  >([]);
  const config = { scenarioId, avatarId, contextId };

  const handleStartChat = useCallback(async () => {
    setIsStarting(true);
    setError(null);
    setSavedMessages([]);
    setReviewTrigger(0);
    setSpokenReport(null);
    setSpokenRequested(false);
    reviewRequested.current = false;
    try {
      const result = await fetchSessionToken(config);
      activeSessionId.current = result.sessionId;
      setSessionToken(result.token);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsStarting(false);
    }
  }, [scenarioId, avatarId, contextId]);

  const handleSessionEnded = useCallback((review = false) => {
    // Ending a conversation never requests analysis automatically.
    void review;
    const sessionId = activeSessionId.current;
    activeSessionId.current = "";
    setSessionToken("");
    if (sessionId && scenarioId.startsWith("faculty-forum-")) {
      void fetch("/api/faculty-forum-session-ended", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({scenarioId,sessionId}), keepalive:true
      }).then(async res=>{
        if(!res.ok)throw Error("Conversation collection could not be confirmed. Please notify the Faculty Forum administrator.");
      }).catch(()=>setError("Conversation collection could not be confirmed. Please notify the Faculty Forum administrator."));
    }
  }, [scenarioId]);

  const handleReportReady = useCallback((report: VerifiedReport) => {
    setSpokenReport(report);
  }, []);

  const handleMessagesChange = useCallback(
    (messages: LiveAvatarSessionMessage[]) => {
      if (messages.length > 0) {
        setSavedMessages(messages);
      }
    },
    [],
  );

  return (
    <section
      aria-labelledby={`${scenarioId}-heading`}
      className="w-full border border-ame-line bg-white shadow-ame"
    >
      <header className="border-b border-ame-line bg-ame-panel px-6 py-5 max-[680px]:p-4">
        <h3
          id={`${scenarioId}-heading`}
          className="mb-1 text-[21px] font-bold leading-tight"
        >
          {name}
        </h3>
        <p className="text-sm text-ame-muted">{kicker}</p>
      </header>
      {children}

      <div>
        {sessionToken ? (
          <AMEAvatarSession
            key={sessionToken}
            sessionAccessToken={sessionToken}
            onSessionEnded={handleSessionEnded}
            title={title}
            scenarioId={scenarioId}
            onMessagesChange={handleMessagesChange}
            voiceOnly={voiceOnly}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(260px,0.85fr)] gap-4 p-[18px] bg-white items-start">
            {spokenRequested && spokenReport ? (
              <SpokenFeedbackVideo
                report={spokenReport}
                voiceOnly={voiceOnly}
                onFinish={() => setSpokenRequested(false)}
              />
            ) : (
              <div className="flex flex-col min-w-0 overflow-hidden rounded-[4px] border border-ame-line bg-ame-black">
                <div className="relative w-full aspect-video overflow-hidden bg-ame-black">
                  {!voiceOnly && <img src={previewImage} alt="" className="absolute inset-0 w-full h-full object-cover" />}
                  {voiceOnly && <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-xl"><PhoneCallIcon/><span>VOI conversation</span></div>}
                  <div className="absolute inset-0 bg-black/35" />
                  <div className="relative z-10 flex h-full flex-col items-center justify-center gap-3 px-4">
                    {error && (
                      <p className="text-sm text-[#f4c7c4] text-center">
                        {error}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-center px-4 py-3.5 bg-ame-panel border-t border-ame-line">
                  <Button
                    onClick={() => void handleStartChat()}
                    disabled={isStarting}
                  >
                    {isStarting ? "Starting..." : "Start Conversation"}
                  </Button>
                </div>
                <ConversationPrompts scenarioId={scenarioId} />
              </div>
            )}
            <TranscriptPanel
              messages={savedMessages}
              compact
              title={title}
              scenarioId={scenarioId}
              reviewTrigger={reviewTrigger}
              onReportReady={handleReportReady}
              onSpokenRequested={() => {
                if (spokenReport) setSpokenRequested(true);
              }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
