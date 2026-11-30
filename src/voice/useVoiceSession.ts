import { useCallback, useState } from "react";
import { useSpeechRecognition } from "./useSpeechRecognition";
import { useSpeechSynthesis } from "./useSpeechSynthesis";
import { VoiceLanguageCode, VoiceState } from "./types";

export interface VoiceSessionOptions {
  language?: VoiceLanguageCode;
  onTranscriptReady?: (transcript: string, confidence: number) => void;
  onStateChange?: (state: VoiceState) => void;
}

export function useVoiceSession(options: VoiceSessionOptions = {}) {
  const { language = "en-IN", onTranscriptReady, onStateChange } = options;

  const [voiceState, setVoiceState] = useState<VoiceState>("idle");

  const updateState = useCallback(
    (newState: VoiceState) => {
      setVoiceState(newState);
      if (onStateChange) {
        onStateChange(newState);
      }
    },
    [onStateChange]
  );

  const recognition = useSpeechRecognition({
    language,
    onTranscriptReady: (transcript, confidence) => {
      // Transition: listening -> processing
      updateState("processing");
      if (onTranscriptReady) {
        onTranscriptReady(transcript, confidence);
      }
    },
    onError: () => {
      updateState("idle");
    },
  });

  const synthesis = useSpeechSynthesis({
    language,
    onStart: () => {
      // Transition: processing -> speaking
      updateState("speaking");
    },
    onEnd: () => {
      // Transition: speaking -> idle
      updateState("idle");
    },
    onError: () => {
      updateState("idle");
    },
  });

  const startSession = useCallback(
    (langOverride?: VoiceLanguageCode) => {
      synthesis.cancel();
      updateState("listening");
      recognition.startListening(langOverride);
    },
    [recognition, synthesis, updateState]
  );

  const stopSession = useCallback(() => {
    recognition.stopListening();
    synthesis.cancel();
    updateState("idle");
  }, [recognition, synthesis, updateState]);

  const speakResponse = useCallback(
    async (text: string, langOverride?: VoiceLanguageCode) => {
      updateState("speaking");
      await synthesis.speak(text, langOverride);
      updateState("idle");
    },
    [synthesis, updateState]
  );

  const resetSession = useCallback(() => {
    recognition.stopListening();
    synthesis.cancel();
    updateState("idle");
  }, [recognition, synthesis, updateState]);

  return {
    voiceState,
    recognition,
    synthesis,
    startSession,
    stopSession,
    speakResponse,
    resetSession,
  };
}
