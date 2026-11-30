# LAYER 9: Runnable Demo Scenarios & Recovery Behaviors (`src/scenarios/`)

## 1. Overview
Layer 9 provides the runnable evaluation suite and interactive demo scenarios for **SARA**. In strict adherence to the project scope lock, Layer 9 implements **exactly five runnable scenarios (A, B, C, D, E)** designed to visibly demonstrate state transitions, error recovery mechanisms, safety gates, and idempotent execution.

The scenarios can be run interactively by seniors and hackathon judges from the dedicated **Official Hackathon Demo Scenarios** drawer on the Home screen (`src/components/screens/HomeScreen.tsx`), as well as via automated unit tests in `tests/scenarios.test.ts`.

---

## 2. Directory Structure & Architecture

```
src/
└── scenarios/
    ├── types.ts          # ScenarioDefinition, ScenarioStepLog, ScenarioId interfaces
    ├── scenarioA.ts      # Scenario A: Full Phone → WhatsApp → Selfie → Email workflow
    ├── scenarioB.ts      # Scenario B: Duplicate Contact & Disambiguation
    ├── scenarioC.ts      # Scenario C: Misheard Instruction & Pending-Only Correction
    ├── scenarioD.ts      # Scenario D: Network Failure & Safe Idempotent Retry
    ├── scenarioE.ts      # Scenario E: User Cancellation Mid-Workflow
    └── index.ts          # Barrel export and ALL_DEMO_SCENARIOS collection
tests/
└── scenarios.test.ts     # Vitest tests verifying all 5 scenarios and recovery invariants
```

---

## 3. The Five Runnable Scenarios

### Scenario A: Full Workflow (`scenarioA.ts`)
- **Key**: `"A"`
- **Workflow**: `CALL_CONTACT → WAIT_FOR_CALL_ENDED → PREPARE_WHATSAPP_MESSAGE → REQUEST_APPROVAL → SEND_WHATSAPP_MESSAGE → CAPTURE_PHOTO → PREVIEW_ATTACHMENT → REQUEST_EMAIL_APPROVAL → SEND_EMAIL → VERIFY_COMPLETION`.
- **Senior Explanation**: SARA calls your son Ravi, waits for you to finish talking, prepares a WhatsApp message that you reached home, asks for your permission, takes a selfie, previews it, and emails it to Surbhi.
- **State Transitions**: `Pending` $\rightarrow$ `Running` $\rightarrow$ `AwaitingApproval` $\rightarrow$ `Completed` sequentially through all 10 tasks.
- **Event Flow**:
  1. `CALL_CONTACT` placed $\rightarrow$ `WAIT_FOR_CALL_ENDED` enters running wait state.
  2. `CALL_ENDED` emitted $\rightarrow$ unblocks `PREPARE_WHATSAPP_MESSAGE`.
  3. `REQUEST_APPROVAL` gate requires explicit senior approval before sending WhatsApp.
  4. Photo capture and email preview follow identical approval gating.
  5. `VERIFY_COMPLETION` checks and marks workflow `Completed`.

### Scenario B: Duplicate Contact & Clarification (`scenarioB.ts`)
- **Key**: `"B"`
- **Senior Explanation**: When you say *"Call Ravi"*, SARA finds two contacts named Ravi Sharma (your Son in Delhi and your Accountant in Mumbai). SARA stops and asks which Ravi you meant instead of guessing.
- **Demonstrated Recovery**:
  1. Queries `SEED_CONTACTS` and detects multiple matches with identical names.
  2. Prevents auto-dialing and activates contact disambiguation dialog (`ContactSelectionModal`).
  3. Senior selects *"Ravi Sharma (Son (Beta))"*.
  4. Plan parameters update with verified phone number (`+91 98765 43210`) and relationship badge.

### Scenario C: Misheard Instruction & In-Flight Correction (`scenarioC.ts`)
- **Key**: `"C"`
- **Senior Explanation**: If background noise or mumbling makes your voice unclear, SARA asks you politely to repeat. If you change your mind (*"change WhatsApp message to I am reaching in 10 minutes"*), SARA updates ONLY the un-sent message while preserving already completed steps.
- **Demonstrated Recovery & Invariants**:
  1. Noisy audio detected $\rightarrow$ returns `needsClarification` with polite clarification question.
  2. Clear audio received $\rightarrow$ step 1 (`CALL_CONTACT`) completes.
  3. User correction received mid-flight $\rightarrow$ `applyCorrection()` updates parameters on `Pending` tasks only.
  4. Invariant verified: Completed call is never mutated or re-executed; pending WhatsApp message updates safely.

### Scenario D: Network Failure & Safe Retry (`scenarioD.ts`)
- **Key**: `"D"`
- **Senior Explanation**: If your home Wi-Fi or mobile network drops right as SARA is sending your message, SARA catches the connection error, waits a moment, and retries safely without sending duplicate messages.
- **Demonstrated Recovery & Invariants**:
  1. Uses `failureInjection.enableNetworkFailure("whatsapp_adapter", "SEND_WHATSAPP_MESSAGE", 1)` to simulate a transient network timeout.
  2. Engine catches typed `NetworkFailureError` and triggers task `retryPolicy` with backoff.
  3. Second attempt succeeds; message marked `Completed`.
  4. Idempotency key (`idem_send_whatsapp_message_...`) ensures already sent tasks are never duplicated.

### Scenario E: Senior Cancellation Mid-Workflow (`scenarioE.ts`)
- **Key**: `"E"`
- **Senior Explanation**: If you tap *"Stop / Cancel"* at any time while SARA is running, all remaining future tasks stop instantly. SARA cleans up all pending listeners and never sends anything without your consent.
- **Demonstrated Recovery**:
  1. Plan begins execution.
  2. Senior triggers cancellation mid-workflow via `globalOrchestrator.cancelWorkflow(workflowId)`.
  3. Orchestrator stops future step dispatching immediately.
  4. All active event bus subscriptions are cleared.
  5. All remaining downstream tasks transition to `Cancelled`, and overall workflow persists as `Cancelled`.

---

## 4. Home Screen Integration

The Home screen (`src/components/screens/HomeScreen.tsx`) features an interactive **Official Hackathon Demo Scenarios** drawer. Each scenario card provides:
- Scenario title and plain-language senior explanation.
- **Run Test $\rightarrow$** button triggering live in-browser execution.
- Real-time terminal log viewer streaming step-by-step progress and status transitions (`[Intent Parsing]`, `[Safety Approval]`, `[Retry Succeeded]`).
- Final result banner (`✓` or `✕`).

---

## 5. Verification & Test Suite

### 5.1 Run All Unit Tests
```bash
npm test
```
**Results**: 10 test files, **93 passed unit tests (0 failures)**:
- `tests/scenarios.test.ts` (7 tests covering all 5 scenarios)
- `tests/sim.test.ts` (8 tests)
- `tests/screens.test.ts` (10 tests)
- `tests/engine.test.ts` (8 tests)
- `tests/planner.test.ts` (16 tests)
- `tests/adapters.test.ts` (12 tests)
- `tests/voice.test.ts` (7 tests)
- `tests/store.test.ts` (13 tests)
- `tests/eventBus.test.ts` (8 tests)
- `tests/ui.test.ts` (4 tests)

### 5.2 Verify Production Build
```bash
npm run build
```
- Compiled cleanly with 0 TypeScript or linting errors.
- Pre-rendered static pages: `5/5`.
