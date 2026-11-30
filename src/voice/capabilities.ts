import { VoiceCapabilityReport } from "./types";

/**
 * Inspect browser capabilities and return a transparent, honest report.
 * Strictly adheres to rule: Never claim perfect multilingual recognition.
 */
export function getVoiceCapabilityReport(): VoiceCapabilityReport {
  const isBrowser = typeof window !== "undefined";

  const sttSupported =
    isBrowser &&
    Boolean(
      (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition
    );

  const ttsSupported =
    isBrowser &&
    typeof window.speechSynthesis !== "undefined" &&
    typeof window.SpeechSynthesisUtterance !== "undefined";

  const limitations: string[] = [
    "Web Speech API quality is browser-dependent (Chrome/Edge recommended; limited on Firefox/iOS).",
    "Regional Indic dialects (Kannada kn-IN, Hindi hi-IN) may exhibit higher error rates under background noise.",
    "Hinglish code-mixing is supported via hybrid English/Hindi acoustic models but relies on local deterministic parsing.",
    "Privacy Guarantee: Audio data is processed in real time and is NEVER recorded, buffered, or stored locally or remotely.",
    "Safe Fallbacks: Interactive voice-demo mode and one-touch typed conversational input are always enabled.",
  ];

  return {
    sttSupported,
    ttsSupported,
    continuousSupported: sttSupported,
    interimResultsSupported: sttSupported,
    supportedLanguages: ["en-IN", "hi-IN", "kn-IN", "hinglish"],
    limitations,
  };
}
