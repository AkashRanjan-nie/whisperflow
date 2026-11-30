# LAYER 7: UI Screens & App Composition

## Overview
Layer 7 implements the complete user-facing presentation layer for **SARA** (Voice-first AI action agent for Indian senior citizens). The screens are designed specifically with accessibility guidelines for seniors (60+): large touch targets ( $\ge 56\text{px}$ ), high contrast text, warm calm palette, plain language non-technical copy, and explicit safety confirmation dialogs for sensitive actions.

All screens are authored as **thin composition layers** with zero business logic inside the components, orchestrating user interaction via Layer 1 (`EventBus`, `Repository`), Layer 2 (`parseIntent`, `buildPlan`), Layer 3 (`WorkflowOrchestrator`), Layer 4 (`AdapterRegistry`, `SEED_CONTACTS`), Layer 5 (`useVoiceSession`), and Layer 6 UI components.

---

## Screen Architecture & Directory Structure

```
src/
├── app/
│   ├── page.tsx                     # Main application shell with tab navigation and modal triggers
│   ├── layout.tsx                   # Senior typography and base Tailwind wrapper
│   └── design-check/page.tsx        # Design showcase route for Layer 6 UI components
├── components/
│   └── screens/
│       ├── HomeScreen.tsx           # Voice interaction, prompt chips, editable transcript, live status
│       ├── ExecutionScreen.tsx      # Step-by-step progress, task status list, pause/cancel controls
│       ├── ApprovalModal.tsx        # Plain-language verification modal for external actions
│       ├── ContactSelectionModal.tsx# Disambiguation modal for duplicate contact names (e.g., Ravi Sharma)
│       ├── CameraPreviewModal.tsx   # Photo preview with retake and confirmation before sending
│       ├── HistoryScreen.tsx        # Saved workflows from local storage with repeat action
│       ├── SettingsScreen.tsx       # Senior font size, voice speed slider, hardware integration status
│       └── index.ts                 # Barrel exports for all screens and modals
└── tests/
    └── screens.test.ts              # Unit tests for screen exports, props contracts, and state logic
```

---

## Screen Details

### A. HomeScreen (`src/components/screens/HomeScreen.tsx`)
- **Large Microphone Button**: Controlled via `useVoiceSession` (`idle`, `listening`, `processing`, `speaking`).
- **Spoken SARA Balloon**: Displays spoken responses and guidance in natural, respectful phrasing ("Namaste! I am SARA...").
- **Editable Transcript**: Displays speech-to-text transcript with click-to-edit fallback for seniors wanting to type or correct words.
- **Language Selector**: Real-time switching between English, Hindi, Kannada, Tamil, Telugu, Marathi, and Bengali.
- **Quick-Start Scenario Cards**: Pre-configured buttons for senior demo tasks:
  1. *"Call Ravi Sharma. After the call ends, WhatsApp him that I reached home. Then take a selfie and email it to Surbhi."*
  2. *"Call Dr. Arvind Kumar and tell him I have a mild headache."*
  3. *"रवि शर्मा को फोन लगाओ और बोलो मैं सुरक्षित घर पहुंच गया।"*
- **Active Task Banner**: Displays when a task is running with quick "View Status", "Pause", or "Stop" buttons.

### B. ExecutionScreen (`src/components/screens/ExecutionScreen.tsx`)
- **Goal Summary**: Highlights the senior user's original spoken request.
- **Progress Bar**: High-contrast progress bar showing step $X$ of $N$ and percent completed.
- **Task Sequence List**: Uses `TaskRow` to render each task with one of the 6 legal task statuses:
  - `Pending` (⏳ Clock)
  - `Running` (🔄 Animated spinner)
  - `AwaitingApproval` (⚠️ Shield)
  - `Completed` (✓ Green check)
  - `Failed` (✕ Red error)
  - `Cancelled` (⊘ Grey slash)
- **Detailed Accordion**: Tapping any row expands task parameters, results, and retry/error logs.
- **Live Controls**: Large "Pause Plan", "Resume Plan", and "Stop / Cancel" buttons wired directly to `globalOrchestrator`.

### C. ApprovalModal (`src/components/screens/ApprovalModal.tsx`)
- **Senior Safety Gate**: Protects seniors against unintended external communications.
- **Plain-Language Summary**: Explains what is being sent, to whom, and displays the exact message text and attachment.
- **Large Action Buttons**:
  - `✓ Yes, Approve & Send` (emits `APPROVAL_GRANTED` to Layer 1 EventBus)
  - `✗ Don't Send (Cancel)` (emits `APPROVAL_DENIED` to Layer 1 EventBus)
- **Zero Auto-Approval**: Strict guarantee that tasks with `requiresApproval = true` will never proceed without this explicit senior tap.

### D. ContactSelectionModal (`src/components/screens/ContactSelectionModal.tsx`)
- **Senior Disambiguation**: Resolves ambiguous contact names (e.g. two "Ravi Sharma" entries in `SEED_CONTACTS`: Son vs. Accountant).
- Shows relationship badges ("Son (Beta)", "Accountant (CA)"), phone numbers, and cities.
- Senior can tap the intended contact or cancel to re-phrase.

### E. CameraPreviewModal (`src/components/screens/CameraPreviewModal.tsx`)
- Displays captured photo from the camera adapter.
- Provides large touch options: `✓ Use This Photo`, `🔄 Take Another`, or `Discard`.

### F. HistoryScreen (`src/components/screens/HistoryScreen.tsx`)
- Retrieves past workflows persisted in browser `localStorage` via `saraRepository.workflows.getAll()`.
- Displays goal, timestamp, completion ratio, and status.
- **Repeat Task**: Clicking "Repeat Task" re-loads the original prompt into the Home screen for single-tap re-execution.
- **Clear History**: Safely clears past stored executions.

### G. SettingsScreen (`src/components/screens/SettingsScreen.tsx`)
- **Voice Speed**: Continuous slider (0.7x to 1.3x) with recommendation for calmer speech pace (0.8x–0.9x).
- **Extra Large Text**: Toggle between 20px base and 24px base (dynamically updates `--sara-base-size` CSS variable).
- **High Contrast Mode**: Increases border widths and surface contrast.
- **Hardware Integration Status**: Inspects `globalAdapterRegistry` to display active mode for each adapter (`REAL` for camera if hardware detected; `SIMULATED` for phone/WhatsApp/email).
- **Privacy Guarantee**: Assures seniors that audio is processed locally and never stored on remote servers.
- **Reset Demo Data**: One-tap reset to fresh hackathon state via `saraRepository.clearDemoData()`.

---

## Navigation & App Shell (`src/app/page.tsx`)
- **Top Bar**: Persistent SARA branding with Hackathon Demo Badge.
- **Bottom Navigation**: High-contrast, 3-tab bar (Home `🎙️`, History `📋`, Settings `⚙️`) with minimum 56px touch height.
- **Toast Notifications**: Non-intrusive floating toasts for success, warnings, and error messages.
- **Real-time Event Synchronization**: Listens to `globalOrchestrator.onEngineEvent` to update active workflow state, pop up approval modals, and trigger spoken feedback.

---

## Verification & Build
- **Unit Test Suite**: 8 test suites, **78 unit tests passing (0 failures)**.
- **Next.js Production Build**: `npm run build` compiled with 0 errors (`Generating static pages (5/5)`).
