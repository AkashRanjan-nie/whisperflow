# LAYER 10: Developer Inspection Panel & Privacy Redaction (`src/devpanel/`, `/dev`)

## 1. Overview
Layer 10 implements a dedicated, read-only **Developer Inspection Panel** hosted at route `/dev`. It is strictly separated from the senior-facing user interface to maintain a distraction-free, senior-accessible environment on the main screen (`/`), while providing engineers, evaluators, and hackathon judges with full real-time visibility into SARA's internal agent execution pipeline.

In compliance with the project specifications:
- **Strictly Read-Only**: Observes live orchestrator state, event bus activity, and adapter registries. Does NOT provide workflow mutation controls beyond a navigation toggle link (`← Back to Senior UI (Home)`).
- **Personal Data Redaction (PII Masking)**: Automatically masks sensitive contact names, telephone numbers, and email addresses from parameters, results, and event logs.
- **Dedicated Route**: Rendered on its own standalone Next.js App Router page at `/dev`.

---

## 2. Directory Structure & Architecture

```
src/
├── app/
│   └── dev/
│       └── page.tsx        # Standalone Next.js route hosting the DevPanel
├── devpanel/
│   ├── masking.ts          # PII masking utilities (phone, email, contact name, deep object mask)
│   ├── DevPanel.tsx        # Read-only developer inspection surface
│   └── index.ts            # Barrel exports for devpanel components and masking utilities
tests/
└── devpanel.test.ts        # Vitest tests verifying masking logic and DevPanel component contracts
```

---

## 3. Developer Panel Inspection Sections

The developer panel is rendered in an engineering-focused dark console theme (`bg-slate-950 font-mono`) with 4 primary inspection tabs:

### 3.1 Overview & Plan
1. **Parsed Intent & Goal**: Displays the active workflow's user goal, workflow ID, plan ID, and lifecycle status.
2. **Current Task in Flight**: Shows the active action type (e.g. `WAIT_FOR_CALL_ENDED`, `SEND_WHATSAPP_MESSAGE`), legal status, safety approval requirement, reproducible idempotency key, and masked input parameters.
3. **Last Event Received**: Live event snapshot from the Layer 1 EventBus displaying event type, unique event ID, timestamp, and masked payload.
4. **Error & Recovery History**: Displays caught errors (e.g., transient network failures, illegal state transitions) and verifies that the engine recovered safely within legal state boundaries.

### 3.2 Tasks & Execution Results
- Complete ordered breakdown of all tasks in the active plan.
- Shows dependencies (`dependsOn`), approval requirements, idempotency keys, and retry policy attempt counters (`currentRetryCount/maxRetries`).
- Displays masked execution result payloads (`maskSensitiveObject(result)`).

### 3.3 Adapter Registry & Modes
- Inspects `globalAdapterRegistry` to display all registered integration adapters:
  - Adapter ID (e.g. `phone_adapter`, `whatsapp_adapter`, `camera_adapter`, `email_adapter`, `contacts_adapter`).
  - Execution mode: `REAL` vs. `SIMULATED`.
  - Supported capabilities (e.g. `["phone", "call"]`, `["whatsapp"]`, `["camera", "photo"]`).

### 3.4 Event Bus History Log
- Real-time audit log of all events dispatched through `globalEventBus` (`CALL_STARTED`, `CALL_ENDED`, `APPROVAL_REQUESTED`, `APPROVAL_GRANTED`, `PHOTO_CAPTURED`, `TASK_STATUS_CHANGED`, etc.).
- Masked JSON payloads preventing data leakage.

---

## 4. Personal Data Masking Specification (`masking.ts`)

| Data Type | Raw Value Example | Masked Output Example | Masking Rule |
| :--- | :--- | :--- | :--- |
| **Phone Number** | `+91 98765 43210` | `+91******10` | Preserves first 3 and last 2 characters; masks middle with `******`. |
| **Email Address** | `surbhi@example.com` | `s***i@example.com` | Preserves first and last letter of username; domain preserved. |
| **Contact Name** | `Ravi Sharma` | `R*** S*****` | Preserves first letter of each word; masks subsequent letters with `*`. |
| **Nested Objects** | Task `params` / Event `payload` | Recursively masked | Automatically detects phone, email, and name keys in objects and arrays. |

---

## 5. Verification & Testing

### 5.1 Unit Tests
```bash
npm test
```
**Results**: 11 test files, **98 passed unit tests (0 failures)**:
- `tests/devpanel.test.ts` (5 tests covering phone, email, name, nested object masking, and component exports)
- `tests/scenarios.test.ts` (7 tests)
- `tests/sim.test.ts` (8 tests)
- `tests/screens.test.ts` (10 tests)
- `tests/engine.test.ts` (8 tests)
- `tests/planner.test.ts` (16 tests)
- `tests/adapters.test.ts` (12 tests)
- `tests/voice.test.ts` (7 tests)
- `tests/store.test.ts` (13 tests)
- `tests/eventBus.test.ts` (8 tests)
- `tests/ui.test.ts` (4 tests)

### 5.2 Production Build Verification
```bash
npm run build
```
- Next.js 14 production build compiled cleanly with zero errors.
- Pre-rendered static pages: `6/6` (including `/`, `/_not-found`, `/design-check`, and `/dev`).
