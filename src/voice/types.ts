export type VoiceState = "idle" | "listening" | "processing" | "speaking";

export type VoiceLanguageCode = "en-IN" | "hi-IN" | "kn-IN" | "hinglish";

export type SpeechRecognitionError =
  | "not-allowed"
  | "no-speech"
  | "network"
  | "audio-capture"
  | "aborted"
  | "unsupported"
  | null;

export interface VoiceCapabilityReport {
  sttSupported: boolean;
  ttsSupported: boolean;
  continuousSupported: boolean;
  interimResultsSupported: boolean;
  supportedLanguages: VoiceLanguageCode[];
  limitations: string[];
}

export interface SpeechRecognitionOptions {
  language?: VoiceLanguageCode;
  continuous?: boolean;
  interimResults?: boolean;
  lowConfidenceThreshold?: number;
  onTranscriptReady?: (transcript: string, confidence: number) => void;
  onError?: (error: SpeechRecognitionError) => void;
}

export interface SpeechSynthesisOptions {
  language?: VoiceLanguageCode;
  rate?: number; // Senior default: 0.9 for clarity
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
}

export interface ScriptedVoiceDemo {
  id: string;
  label: string;
  language: VoiceLanguageCode;
  transcript: string;
}
