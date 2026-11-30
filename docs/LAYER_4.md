# Layer 4: Integration Adapters & Seed Data (`src/adapters/`, `src/data/`)

## 1. Overview
Layer 4 implements SARA's integration adapters and domain seed datasets. In strict adherence to the **Scope Lock**, Layer 4 owns `src/adapters/` and `src/data/`. It builds no UI screens, communicates with the engine exclusively through the Layer 1 `Adapter` interface, emits events through the Layer 1 `EventBus`, and explicitly tags all simulated actions with `simulated: true`.

---

## 2. Exported Components & Architecture

### 2.1 Seed Contacts (`src/data/seedContacts.ts`)
- **Dual "Ravi Sharma" Entries (Disambiguation Support)**:
  - `contact_ravi_son`: Ravi Sharma — Son (Beta), New Delhi, `+91 98765 43210`, quick-dial enabled.
  - `contact_ravi_accountant`: Ravi Sharma — Accountant (CA), Mumbai, `+91 98111 22233`.
- **Primary Beneficiary & Emergency Contacts**:
  - `contact_surbhi`: Surbhi — Daughter-in-law (Bahu), Bengaluru, `+91 98222 33344`, `surbhi@example.com`.
  - `contact_dr_arvind`: Dr. Arvind Sharma — Family Doctor / Cardiologist, New Delhi, `+91 98333 44455`.
  - `contact_priya`: Priya Patel — Neighbor & Keyholder, New Delhi, `+91 98444 55566`.
  - `contact_ramesh_gowda`: Ramesh Gowda — Grandson (Mommagga), Mysuru / Bengaluru, `+91 98555 66677`.
  - `contact_suresh_chemist`: Suresh Kumar — Chemist (Apollo Pharmacy), Bengaluru, `+91 98666 77788`.
- **Search Utility**: `searchSeedContacts(query)` returns all partial/case-insensitive matches across name, relationship, city, and phone number, allowing the UI and engine to handle duplicates cleanly.

### 2.2 Integration Adapters (`src/adapters/`)

#### 1. `PhoneAdapter` (`phoneAdapter.ts`)
- **Mode**: `"SIMULATED"`
- **Capabilities**: `["phone", "call"]`
- **Behavior**: Emits `AppEventType.CALL_STARTED` with contact details. Returns `simulated: true`. Does not render UI directly; Layer 8 simulation UIs listen to `CALL_STARTED` to render active call screens.

#### 2. `WhatsAppAdapter` (`whatsappAdapter.ts`)
- **Mode**: `"SIMULATED"`
- **Capabilities**: `["whatsapp"]`
- **Behavior**:
  - `PREPARE_WHATSAPP_MESSAGE`: Emits `AppEventType.MESSAGE_PREPARED`.
  - `SEND_WHATSAPP_MESSAGE`: Emits `AppEventType.MESSAGE_SENT`. Explicitly reports `simulated: true` and includes demo mode sandbox notices. Never claims real WhatsApp delivery.

#### 3. `EmailAdapter` (`emailAdapter.ts`)
- **Mode**: `"SIMULATED"`
- **Capabilities**: `["email"]`
- **Behavior**: Emits `AppEventType.EMAIL_PREPARED` and `EMAIL_SENT`. Never invokes external SMTP endpoints.

#### 4. `CameraAdapter` (`cameraAdapter.ts`)
- **Mode**: Dynamic (`"REAL"` when `navigator.mediaDevices.getUserMedia` is available and permitted; otherwise `"SIMULATED"`).
- **Capabilities**: `["camera", "photo"]`
- **Hardware Integration**: Requests camera permissions **only** when the capture task runs. In supported browser environments, captures live frames to an off-screen canvas and immediately stops stream tracks.
- **Fallbacks & Safety**:
  - If user denies permission, throws typed `PermissionDeniedError("CAMERA", "Take Selfie / Photo")` with a safe alternative suggestion.
  - In headless/SSR/Node environments without media devices, falls back to a senior-friendly simulated SVG selfie data URL (`SAMPLE_SELFIE_DATA_URL`).
  - Emits `AppEventType.PHOTO_CAPTURED` with photo metadata.

#### 5. `ContactsAdapter` (`contactsAdapter.ts`)
- **Mode**: `"SIMULATED"`
- **Capabilities**: `["contacts", "search_contact", "select_contact"]`
- **Behavior**: Queries seed data and persistent overrides in `saraRepository.contacts`. Emits `AppEventType.CONTACT_SELECTED` on single matches and reports `hasDuplicates: true` when multiple matches exist.

### 2.3 Failure Injection Controller (`src/adapters/failureInjection.ts`)
- Controllable hook for testing offline, network-failure, and permission-denied recovery scenarios.
- **Flags**: Off by default (`networkFailure: false`, `permissionDenied: false`).
- **Methods**: `enableNetworkFailure()`, `disableNetworkFailure()`, `enablePermissionDenied()`, `reset()`.
- Throws typed `NetworkFailureError` and `PermissionDeniedError` consumed by Layer 3 orchestrator retry policies.

### 2.4 Registry Initializer (`src/adapters/index.ts`)
- `initializeDefaultAdapters(registry)`: Instantiates and registers all 5 adapters into `AdapterRegistry`.

---

## 3. How to Test

### 3.1 Run All Unit Tests
```bash
npm test
```
**Test Results**: 5 test files, 57 passing unit tests (0 failures).
- `tests/adapters.test.ts` (12 tests):
  - Interface compliance and mode reporting across all 5 adapters.
  - Duplicate detection for "Ravi Sharma" (Son vs Accountant).
  - Phone, WhatsApp, and Email event emission with `simulated: true`.
  - CameraAdapter fallback to sample image and `PermissionDeniedError` verification.
  - Failure injection hook toggling network failures and recovery.
  - End-to-end multi-task execution against the Layer 3 `WorkflowOrchestrator`.

### 3.2 Production Build Verification
```bash
npm run build
```

---

## 4. Known Gaps & Forward Compatibility
- **Layer 5 (Voice)**: Speech synthesis and recognition will map spoken queries to contact searches and voice prompts.
- **Layer 8 (Simulations)**: Visual mockups for WhatsApp chats, incoming phone calls, and camera viewfinders will react to the events emitted by these adapters.
