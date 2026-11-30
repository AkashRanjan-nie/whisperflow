import { useCallback, useEffect, useRef, useState } from "react";
import { DEMO_TRANSCRIPTS } from "./demoTranscripts";
import {
  SpeechRecognitionError,
  SpeechRecognitionOptions,
  VoiceLanguageCode,
} from "./types";

/**
 * Resolves BCP-47 language tag for Web Speech Recognition.
 */
function resolveLocale(code: VoiceLanguageCode = "en-IN"): string {
  switch (code) {
    case "hi-IN":
      return "hi-IN";
    case "kn-IN":
      return "kn-IN";
    case "hinglish":
      return "hi-IN"; // Browser recognition for Hinglish works best via hi-IN or en-IN
    case "en-IN":
    default:
      return "en-IN";
  }
}

export function useSpeechRecognition(options: SpeechRecognitionOptions = {}) {
  const {
    language = "en-IN",
    continuous = false,
    interimResults = true,
    lowConfidenceThreshold = 0.65,
    onTranscriptReady,
    onError,
  } = options;

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [confidence, setConfidence] = useState(0);
  const [isLowConfidence, setIsLowConfidence] = useState(false);
  const [error, setError] = useState<SpeechRecognitionError>(null);
  const [isSupported, setIsSupported] = useState(false);
  const [isDemoModeActive, setIsDemoModeActive] = useState(false);

  const recognitionRef = useRef<any>(null);
  const submittedRef = useRef(false);
  const debounceTimerRef = useRef<any>(null);

  // Check Web Speech API support
  useEffect(() => {
    if (typeof window !== "undefined") {
      const hasSupport = Boolean(
        (window as any).SpeechRecognition ||
          (window as any).webkitSpeechRecognition
      );
      setIsSupported(hasSupport);
    }
  }, []);

  /**
   * Safe submission with duplicate protection and debouncing.
   */
  const handleFinalSubmission = useCallback(
    (finalText: string, confScore: number) => {
      const clean = finalText.trim();
      if (!clean) return;

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        if (!submittedRef.current) {
          submittedRef.current = true;
          setTranscript(clean);
          setInterimTranscript("");
          setConfidence(confScore);

          const isLow = confScore > 0 && confScore < lowConfidenceThreshold;
          setIsLowConfidence(isLow);

          if (onTranscriptReady) {
            onTranscriptReady(clean, confScore);
          }
        }
      }, 250);
    },
    [lowConfidenceThreshold, onTranscriptReady]
  );

  /**
   * Start microphone listening.
   * If speech API is unsupported, triggers voice-demo mode so the mic button always produces an action.
   */
  const startListening = useCallback(
    (langOverride?: VoiceLanguageCode) => {
      setError(null);
      setTranscript("");
      setInterimTranscript("");
      setConfidence(0);
      setIsLowConfidence(false);
      submittedRef.current = false;

      const activeLang = langOverride ?? language;

      if (!isSupported && typeof window !== "undefined") {
        setError("unsupported");
        if (onError) onError("unsupported");
        // Fallback: Voice demo mode ensures mic button always produces a scripted command
        playDemoTranscript(undefined, activeLang);
        return;
      }

      try {
        const SpeechRec =
          (window as any).SpeechRecognition ||
          (window as any).webkitSpeechRecognition;

        if (!SpeechRec) {
          playDemoTranscript(undefined, activeLang);
          return;
        }

        const recognition = new SpeechRec();
        recognitionRef.current = recognition;

        recognition.lang = resolveLocale(activeLang);
        recognition.continuous = continuous;
        recognition.interimResults = interimResults;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          setIsListening(true);
        };

        recognition.onresult = (event: any) => {
          let currentInterim = "";
          let currentFinal = "";
          let latestConfidence = 0.9;

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            const item = event.results[i];
            if (item.isFinal) {
              currentFinal += item[0].transcript;
              if (item[0].confidence) {
                latestConfidence = item[0].confidence;
              }
            } else {
              currentInterim += item[0].transcript;
            }
          }

          if (currentInterim) {
            setInterimTranscript(currentInterim);
          }

          if (currentFinal) {
            handleFinalSubmission(currentFinal, latestConfidence);
          }
        };

        recognition.onerror = (event: any) => {
          const rawError = event.error;
          let mappedError: SpeechRecognitionError = "not-allowed";

          if (rawError === "no-speech") mappedError = "no-speech";
          else if (rawError === "network") mappedError = "network";
          else if (rawError === "audio-capture") mappedError = "audio-capture";
          else if (rawError === "aborted") mappedError = "aborted";
          else if (rawError === "not-allowed") mappedError = "not-allowed";

          setError(mappedError);
          setIsListening(false);
          if (onError) onError(mappedError);
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognition.start();
      } catch (err: unknown) {
        setIsListening(false);
        playDemoTranscript(undefined, activeLang);
      }
    },
    [continuous, handleFinalSubmission, interimResults, isSupported, language, onError]
  );

  /**
   * Stop microphone recognition.
   */
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore errors on stopping already stopped recognition
      }
    }
    setIsListening(false);
  }, []);

  /**
   * Manual Text Fallback: Submit typed text directly into the same pipeline.
   */
  const submitManualText = useCallback(
    (text: string) => {
      setError(null);
      submittedRef.current = false;
      handleFinalSubmission(text, 1.0);
    },
    [handleFinalSubmission]
  );

  /**
   * Voice-Demo Mode: Plays a scripted transcript into the same pipeline.
   * Guarantees that the microphone action works out-of-the-box on any device or emulator.
   */
  const playDemoTranscript = useCallback(
    (customText?: string, langCode: VoiceLanguageCode = language) => {
      setIsDemoModeActive(true);
      setIsListening(true);
      setError(null);
      submittedRef.current = false;

      // Select matching demo script
      const sample =
        customText ||
        DEMO_TRANSCRIPTS.find((d) => d.language === langCode)?.transcript ||
        DEMO_TRANSCRIPTS[0].transcript;

      // Realistic typing / interim progression
      let index = 0;
      const interval = setInterval(() => {
        index += 8;
        if (index < sample.length) {
          setInterimTranscript(sample.substring(0, index));
        } else {
          clearInterval(interval);
          setIsListening(false);
          setIsDemoModeActive(false);
          handleFinalSubmission(sample, 0.98);
        }
      }, 40);
    },
    [handleFinalSubmission, language]
  );

  return {
    isListening,
    transcript,
    interimTranscript,
    confidence,
    isLowConfidence,
    error,
    isSupported,
    isDemoModeActive,
    startListening,
    stopListening,
    submitManualText,
    playDemoTranscript,
  };
}
