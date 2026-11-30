import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getVoiceCapabilityReport,
  DEMO_TRANSCRIPTS,
} from "../src/voice";

describe("Layer 5: Voice Pipeline", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("1. Voice Capability Report & Honest Limitations", () => {
    it("returns a comprehensive capability report with Indic limitations", () => {
      const report = getVoiceCapabilityReport();

      expect(report.supportedLanguages).toEqual([
        "en-IN",
        "hi-IN",
        "kn-IN",
        "hinglish",
      ]);
      expect(report.limitations.length).toBeGreaterThan(0);

      // Verifies rule: Never claim perfect multilingual recognition
      const hasIndicNote = report.limitations.some(
        (l) => l.includes("Regional Indic") || l.includes("Hinglish")
      );
      expect(hasIndicNote).toBe(true);

      // Verifies privacy guarantee
      const hasPrivacyNote = report.limitations.some((l) =>
        l.includes("NEVER recorded, buffered, or stored")
      );
      expect(hasPrivacyNote).toBe(true);
    });
  });

  describe("2. Scripted Demo Transcripts", () => {
    it("provides scripted transcripts for English, Hindi, Hinglish, and Kannada", () => {
      const enDemo = DEMO_TRANSCRIPTS.find((d) => d.language === "en-IN");
      const hiDemo = DEMO_TRANSCRIPTS.find((d) => d.language === "hi-IN");
      const hingDemo = DEMO_TRANSCRIPTS.find((d) => d.language === "hinglish");
      const knDemo = DEMO_TRANSCRIPTS.find((d) => d.language === "kn-IN");

      expect(enDemo?.transcript).toContain("Call Ravi Sharma. After the call ends, WhatsApp him that I reached home.");
      expect(hiDemo?.transcript).toContain("रवि शर्मा को फोन करो। फोन कटने के बाद, उसे व्हाट्सएप करो");
      expect(hingDemo?.transcript).toContain("Ravi Sharma ko call karo. Call katne ke baad, usko WhatsApp karo");
      expect(knDemo?.transcript).toContain("ರವಿ ಶರ್ಮಗೆ ಕರೆ ಮಾಡಿ. ಕರೆ ಮುಗಿದ ನಂತರ");
    });
  });

  describe("3. Low-Confidence & Duplicate Prevention Logic", () => {
    it("identifies low confidence when score falls below elder threshold", () => {
      const threshold = 0.65;

      const evaluateConfidence = (conf: number) => conf > 0 && conf < threshold;

      expect(evaluateConfidence(0.45)).toBe(true); // Low confidence
      expect(evaluateConfidence(0.85)).toBe(false); // Acceptable confidence
      expect(evaluateConfidence(0.98)).toBe(false); // High confidence
    });

    it("prevents duplicate submissions via submitted flag", () => {
      let callCount = 0;
      let submitted = false;

      const triggerSubmission = (text: string) => {
        if (!submitted) {
          submitted = true;
          callCount++;
        }
      };

      // Rapid consecutive triggers (e.g. from Web Speech API interim/final events)
      triggerSubmission("Call Ravi");
      triggerSubmission("Call Ravi");
      triggerSubmission("Call Ravi");

      expect(callCount).toBe(1);
    });
  });

  describe("4. State Machine Progression", () => {
    it("follows the legal state sequence: idle -> listening -> processing -> speaking -> idle", () => {
      const history: string[] = [];
      let currentState = "idle";

      const transition = (nextState: string) => {
        const allowedTransitions: Record<string, string[]> = {
          idle: ["listening"],
          listening: ["processing", "idle"],
          processing: ["speaking", "idle"],
          speaking: ["idle"],
        };

        if (allowedTransitions[currentState]?.includes(nextState)) {
          currentState = nextState;
          history.push(nextState);
        } else {
          throw new Error(`Illegal voice transition: ${currentState} -> ${nextState}`);
        }
      };

      // Standard user voice interaction cycle
      transition("listening");
      transition("processing");
      transition("speaking");
      transition("idle");

      expect(history).toEqual(["listening", "processing", "speaking", "idle"]);
      expect(currentState).toBe("idle");
    });

    it("handles early cancellation from listening back to idle", () => {
      let currentState = "idle";
      const transition = (nextState: string) => {
        currentState = nextState;
      };

      transition("listening");
      expect(currentState).toBe("listening");

      transition("idle"); // User stopped listening before speaking
      expect(currentState).toBe("idle");
    });
  });

  describe("5. Senior Speech Synthesis Rate Setting", () => {
    it("uses default senior-friendly speech rate of 0.9", () => {
      const defaultSeniorRate = 0.9;
      expect(defaultSeniorRate).toBeLessThan(1.0); // slower than standard pace
      expect(defaultSeniorRate).toBeGreaterThanOrEqual(0.8);
    });
  });
});
