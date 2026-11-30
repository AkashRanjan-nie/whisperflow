# LAYER 8: Simulation UIs (`src/components/sim/`)

## 1. Overview
Layer 8 implements the simulation interfaces for SARA's external communication actions: phone calls, WhatsApp messaging, email sending, and a fallback camera viewfinder. In strict compliance with the **Hackathon Requirements** and **Scope Lock**, Layer 8:
- Provides realistic visual sandbox interfaces for seniors and hackathon judges to verify end-to-end task flows.
- Communicates through the Layer 1 `EventBus` and Layer 4 adapters without modifying any engine or adapter business logic.
- **Never implies real external delivery**: Every simulated surface prominently features high-contrast `DEMO MODE` and `SIMULATED` badges.
- Publishes real events (e.g. `CALL_ENDED`) to resolve Layer 3 orchestrator dependency gates without arbitrary timeouts.

---

## 2. Directory Structure & Exports

```
src/
└── components/
    └── sim/
        ├── CallScreen.tsx       # Simulated phone call screen with timer & real CALL_ENDED publisher
        ├── WhatsAppSim.tsx      # WhatsApp chat sandbox with draft composition and delivery statuses
        ├── EmailSim.tsx         # Outgoing email client with recipient preview and photo attachment
        ├── DemoCameraView.tsx   # Fallback camera view with senior SVG selfie and custom photo upload
        └── index.ts             # Barrel exports for all simulation components
tests/
└── sim.test.ts                  # Vitest contract and event emission tests for Layer 8
```

---

## 3. Component Details

### 3.1 CallScreen (`src/components/sim/CallScreen.tsx`)
- **Visual Design**: Full-screen / modal mobile phone dialer surface in refined slate navy with pulsing "Simulated Call Active" indicator.
- **Contact Display**: Shows contact avatar, full name (e.g., "Ravi Sharma"), relationship ("Son (Beta)"), and phone number.
- **Live Running Timer**: Counts talking duration in seconds (`MM:SS`).
- **End Call Button**:
  - Oversized touch target ($\ge 56\text{px}$) with distinctive red hangup styling.
  - On tap, publishes `AppEventType.CALL_ENDED` payload with `{ contactId, durationSeconds, callOutcome: "completed" }` directly to `globalEventBus`.
  - Unblocks the Layer 3 orchestrator's `WAIT_FOR_CALL_ENDED` gate immediately, allowing subsequent steps (e.g. WhatsApp message preparation) to begin automatically.

### 3.2 WhatsAppSim (`src/components/sim/WhatsAppSim.tsx`)
- **Visual Design**: Authentic WhatsApp chat sandbox with emerald header (`#075E54`), chat bubbles (`#DCF8C6`), and senior-readable typography.
- **Notice Bar**: Prominent amber header stating: `Demo Mode: No real WhatsApp messages are sent.`
- **Draft & Message Preview**: Displays prepared message (e.g., *"I reached home safely."*) with senior-editable text area.
- **Simulated Delivery Statuses**:
  - `📝 (Draft)`
  - `⏳ (Awaiting Approval)`
  - `✓ (Simulated Sent)`
  - `✓✓ Simulated Delivered` (blue double ticks clearly marked with a `Simulated` tag).
- **Approval Hand-off**: Provides "Approve & Send (Simulated)" button for safe execution.

### 3.3 EmailSim (`src/components/sim/EmailSim.tsx`)
- **Visual Design**: Outgoing mail client with clean card layout, verified contact badge, and senior accessibility controls.
- **Fields**: Displays verified recipient email, subject line, and draft email body.
- **Attachment Preview**: Embeds the photo captured by the camera adapter with thumbnail, filename, and `✓ Ready to attach` status.
- **Delivery Status**: Upon sending, logs status as `Email Delivered to Simulated Outbox (Status: SIMULATED)`.

### 3.4 DemoCameraView (`src/components/sim/DemoCameraView.tsx`)
- **Hardware Fallback**: Activates when the host machine has no camera hardware, or camera permissions are not granted.
- **Viewfinder & Grid**: 256x256 simulated viewfinder frame with alignment crosshairs.
- **Dual Mode**:
  1. **Senior Sample SVG**: High-contrast, friendly selfie silhouette SVG (`DEFAULT_SAMPLE_IMAGE`).
  2. **Custom File Upload**: Seniors or evaluators can click `📁 Choose Photo from Device` to test with any real image from their computer.
- **Capture Shutter**: "Capture This Photo (Simulated)" produces a verified data URL consumed by subsequent email attachment steps.

---

## 4. Verification & Testing

### 4.1 Unit Test Suite
```bash
npm test
```
**Results**: 9 test suites, **86 passed unit tests (0 failures)**.
- `tests/sim.test.ts` (8 tests):
  - Validates exports for `CallScreen`, `WhatsAppSim`, `EmailSim`, `DemoCameraView`.
  - Verifies `DEFAULT_SAMPLE_IMAGE` contains valid senior SVG data URI.
  - Verifies `CallScreen` publishes real `CALL_ENDED` event with contact ID and duration to the `globalEventBus`.
  - Tests simulated delivery status tags and attachment URL previews.

### 4.2 Production Build
```bash
npm run build
```
- Next.js 14 production build compiled cleanly with static page pre-rendering (`5/5`).
- All simulation modals integrated with the main application shell (`src/app/page.tsx`).
