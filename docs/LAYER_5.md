# Layer 5: Voice Recognition & Synthesis Pipeline (`src/voice/`)

## 1. Overview
Layer 5 implements SARA's voice interaction pipeline designed specifically for Indian senior citizens. In adherence to the **Scope Lock**, Layer 5 owns `src/voice/`. It does not render UI screens, does not connect directly to the planner or adapters, and guarantees zero permanent audio storage.

---

## 2. Exported Hooks & Modules

### 2.1 `useSpeechRecognition` (`src/voice/useSpeechRecognition.ts`)
```typescript
function useSpeechRecognition(options?: SpeechRecognitionOptions): {
  isListening: boolean;
  transcript: string;
  interimTranscript: string;
  confidence: number;
  isLowConfidence: boolean;
  error: SpeechRecognitionError;
  isSupported: boolean;
  isDemoModeActive: boolean;
  startListening: (lang?: VoiceLanguageCode) => void;
  stopListening: () => void;
  submitManualText: (text: string) => void;
  playDemoTranscript: (customText?: string, lang?: VoiceLanguageCode) => void;
}
```
- **Web Speech Feature Detection**: Automatically checks `SpeechRecognition || webkitSpeechRecognition`.
- **Language Code Mapping**: Supports `en-IN`, `hi-IN`, `kn-IN`, and `hinglish` (via hybrid acoustic mapping).
- **Interim & Final Transcripts**: Displays live words as spoken; emits final clean transcript when user pauses.
- **Low-Confidence Detection**: Flags `isLowConfidence = true` whenever recognition confidence drops below `0.65`, allowing UI prompts asking the senior to repeat without guessing.
- **Duplicate Prevention**: Combines a 250ms debounce with an atomic `submittedRef` flag to guarantee final transcripts are submitted exactly once.
- **Privacy Guarantee**: Audio stream is processed strictly in-memory by browser speech primitives and is **never** recorded, buffered, or stored to disk or network.
- **Text-Input Fallback**: `submitManualText(text)` allows seniors or caretakers in noisy environments to type commands directly through the same pipeline.
- **Voice-Demo Mode**: `playDemoTranscript()` plays scripted transcripts with interim progression so the microphone button always initiates a realistic flow on emulators, desktop browsers, or when microphone access is restricted.

### 2.2 `useSpeechSynthesis` (`src/voice/useSpeechSynthesis.ts`)
```typescript
function useSpeechSynthesis(options?: SpeechSynthesisOptions): {
  isSpeaking: boolean;
  isSupported: boolean;
  availableVoices: SpeechSynthesisVoice[];
  speak: (text: string, lang?: VoiceLanguageCode) => Promise<void>;
  cancel: () => void;
}
```
- **Elder-Friendly Pacing**: Defaults to `rate: 0.9` for slower, clearer spoken responses.
- **Intelligent Voice Selection**: Iterates `window.speechSynthesis.getVoices()` to pick the best matching native voice by exact tag (`hi-IN`, `kn-IN`, `en-IN`) or language prefix.
- **Graceful Failure Handling**: In environments where TTS is unavailable, resolves the Promise immediately without throwing or hanging the UI.

### 2.3 `useVoiceSession` (`src/voice/useVoiceSession.ts`)
```typescript
function useVoiceSession(options?: VoiceSessionOptions): {
  voiceState: VoiceState; // "idle" | "listening" | "processing" | "speaking"
  recognition: ReturnType<typeof useSpeechRecognition>;
  synthesis: ReturnType<typeof useSpeechSynthesis>;
  startSession: (lang?: VoiceLanguageCode) => void;
  stopSession: () => void;
  speakResponse: (text: string, lang?: VoiceLanguageCode) => Promise<void>;
  resetSession: () => void;
}
```
- **Unified 4-Phase Finite State Machine**:
  $$\text{idle} \xrightarrow{\text{user taps mic}} \text{listening} \xrightarrow{\text{transcript ready}} \text{processing} \xrightarrow{\text{system responds}} \text{speaking} \xrightarrow{\text{done}} \text{idle}$$

### 2.4 Capability Reporting (`src/voice/capabilities.ts`)
```typescript
function getVoiceCapabilityReport(): VoiceCapabilityReport
```
- **Transparent Capability Assessment**:
  - Reports status of speech recognition and synthesis support.
  - Documents real-world limitations: Indic recognition variability across browser vendors, background noise vulnerability, and hybrid Hinglish acoustic processing.
  - Verifies zero-storage privacy compliance.

### 2.5 Scripted Demo Transcripts (`src/voice/demoTranscripts.ts`)
- Pre-scripted benchmark sentences for the hackathon prototype:
  - **English**: *"Call Ravi Sharma. After the call ends, WhatsApp him that I reached home. Then take a selfie and email it to Surbhi."*
  - **Hindi**: *"रवि शर्मा को फोन करो। फोन कटने के बाद, उसे व्हाट्सएप करो कि मैं घर पहुंच गया। फिर एक सेल्फी लो और सुरभि को ईमेल करो।"*
  - **Hinglish**: *"Ravi Sharma ko call karo. Call katne ke baad, usko WhatsApp karo ki main ghar pahunch gaya. Fir ek selfie lo aur Surbhi ko email kardo."*
  - **Kannada**: *"ರವಿ ಶರ್ಮಗೆ ಕರೆ ಮಾಡಿ. ಕರೆ ಮುಗಿದ ನಂತರ, ನಾನು ಮನೆಗೆ ತಲುಪಿದೆ ಎಂದು ಅವರಿಗೆ ವಾಟ್ಸಾಪ್ ಮಾಡಿ. ನಂತರ ಸೆಲ್ಫಿ ತೆಗೆದುಕೊಂಡು ಸುರಭಿಗೆ ಇಮೇಲ್ ಮಾಡಿ."*

---

## 3. How to Test

### 3.1 Run Unit Tests
```bash
npm test
```
**Test Results**: 6 test files, 64 passing unit tests (0 failures).
- `tests/voice.test.ts` (7 tests):
  - Capability report structure, limitation notes, and privacy checks.
  - Scripted demo transcripts in all four supported Indic/English languages.
  - Low-confidence flag detection.
  - Duplicate submission prevention.
  - 4-phase state machine progression and early cancellation.
  - Senior-oriented speech rate configuration.

### 3.2 Production Build Verification
```bash
npm run build
```

---

## 4. Known Gaps & Forward Compatibility
- **Layer 6 (Design System)**: Accessible visual indicators (audio pulse animations, large mic button styles, high contrast badges) will wrap these hooks.
- **Layer 7 (Screens)**: Home screen will attach `useVoiceSession` to the central mic trigger and feed transcripts into Layer 2's `parseIntent`.
