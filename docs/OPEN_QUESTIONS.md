# SARA - Open Architecture Questions & Deferred Decisions

This document records architectural questions, edge cases, and missing elements identified during Layer 1 implementation, preserved in accordance with the project Scope Lock rules.

---

### 1. Indic Language Voice Pipeline (Layer 5)
- **Question**: Web Speech API (`SpeechRecognition` / `SpeechSynthesis`) support varies significantly across browsers on Android and desktop, especially for non-Hindi regional Indic dialects (e.g., Marathi, Tamil, Telugu).
- **Options**:
  1. Standard browser Web Speech API with graceful fallback to typed conversational chips if STT is unavailable.
  2. Optional external cloud STT/TTS integration when an API key is provided, falling back to Web Speech API.
- **Decision Deferred To**: Layer 5 (Voice).

### 2. WhatsApp Integration Mechanism (Layer 4)
- **Question**: When running on mobile vs desktop browser, how should simulated vs real WhatsApp messages be dispatched?
- **Options**:
  1. `https://api.whatsapp.com/send?phone=...&text=...` URI intent for real mode.
  2. Simulated WhatsApp chat sandbox screen with status badges for hackathon demo mode.
- **Decision Deferred To**: Layer 4 (Adapters) & Layer 8 (Simulations).

### 3. Task Timeout & Background Resumption (Layer 3)
- **Question**: For tasks waiting for user action (e.g., `WAIT_FOR_CALL_ENDED` or `AwaitingApproval`), what is the timeout policy if the user closes or backgrounds the tab?
- **Current Baseline**: Browser `localStorage` persists workflow state with timestamps so state survives page refresh. Auto-expiration or reminder timers should be defined in Layer 3.
- **Decision Deferred To**: Layer 3 (Engine).

### 4. Contact Sync & Storage Limits (Layer 4)
- **Question**: Should SARA support importing contacts via standard vCard `.vcf` file, or strictly rely on seed data + user manual additions via voice/UI?
- **Current Baseline**: `localStorage` contacts repository holds overrides; seed data will provide default trusted contacts (Son, Doctor, Neighbor).
- **Decision Deferred To**: Layer 4 (Adapters).
