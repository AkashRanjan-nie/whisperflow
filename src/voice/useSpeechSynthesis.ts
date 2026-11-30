import { useCallback, useEffect, useRef, useState } from "react";
import { SpeechSynthesisOptions, VoiceLanguageCode } from "./types";

function resolveLocale(code: VoiceLanguageCode = "en-IN"): string {
  switch (code) {
    case "hi-IN":
      return "hi-IN";
    case "kn-IN":
      return "kn-IN";
    case "hinglish":
      return "hi-IN";
    case "en-IN":
    default:
      return "en-IN";
  }
}

export function useSpeechSynthesis(options: SpeechSynthesisOptions = {}) {
  const {
    language = "en-IN",
    rate = 0.9, // Elder-friendly slower pacing for clear articulation
    pitch = 1.0,
    onStart,
    onEnd,
    onError,
  } = options;

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Load available voices
  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      setIsSupported(true);

      const updateVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        setAvailableVoices(voices);
      };

      updateVoices();
      window.speechSynthesis.onvoiceschanged = updateVoices;

      return () => {
        window.speechSynthesis.onvoiceschanged = null;
      };
    }
  }, []);

  /**
   * Select best voice for the chosen Indic or English language code.
   */
  const pickVoiceForLanguage = useCallback(
    (langCode: VoiceLanguageCode, voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null => {
      const targetLocale = resolveLocale(langCode).toLowerCase();
      const langPrefix = targetLocale.split("-")[0];

      // 1. Exact match (e.g. hi-IN or en-IN)
      const exact = voices.find(
        (v) => v.lang.toLowerCase().replace("_", "-") === targetLocale
      );
      if (exact) return exact;

      // 2. Prefix match (e.g. hi or kn or en)
      const prefix = voices.find((v) =>
        v.lang.toLowerCase().startsWith(langPrefix)
      );
      if (prefix) return prefix;

      // 3. Fallback to default or first available voice
      return voices.find((v) => v.default) ?? voices[0] ?? null;
    },
    []
  );

  /**
   * Speak text out loud.
   * If speech synthesis is unavailable or denied, resolves gracefully without throwing.
   */
  const speak = useCallback(
    (text: string, langOverride?: VoiceLanguageCode): Promise<void> => {
      return new Promise<void>((resolve) => {
        const clean = text.trim();
        if (!clean) {
          resolve();
          return;
        }

        if (!isSupported || typeof window === "undefined" || !window.speechSynthesis) {
          // Graceful fallback: simulated speech completion
          setIsSpeaking(false);
          resolve();
          return;
        }

        try {
          // Cancel any ongoing speech before starting new utterance
          window.speechSynthesis.cancel();

          const activeLang = langOverride ?? language;
          const utterance = new SpeechSynthesisUtterance(clean);
          utteranceRef.current = utterance;

          utterance.lang = resolveLocale(activeLang);
          utterance.rate = rate;
          utterance.pitch = pitch;

          const matchedVoice = pickVoiceForLanguage(activeLang, availableVoices);
          if (matchedVoice) {
            utterance.voice = matchedVoice;
          }

          utterance.onstart = () => {
            setIsSpeaking(true);
            if (onStart) onStart();
          };

          utterance.onend = () => {
            setIsSpeaking(false);
            if (onEnd) onEnd();
            resolve();
          };

          utterance.onerror = (err) => {
            setIsSpeaking(false);
            if (onError) onError(err.error);
            resolve(); // Always resolve gracefully to prevent UI freeze
          };

          window.speechSynthesis.speak(utterance);
        } catch (err: unknown) {
          setIsSpeaking(false);
          resolve();
        }
      });
    },
    [availableVoices, isSupported, language, onEnd, onError, onStart, pickVoiceForLanguage, pitch, rate]
  );

  /**
   * Cancel ongoing speech immediately.
   */
  const cancel = useCallback(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore errors on cancelling
      }
    }
    setIsSpeaking(false);
  }, []);

  return {
    isSpeaking,
    isSupported,
    availableVoices,
    speak,
    cancel,
  };
}
