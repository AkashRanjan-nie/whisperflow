# Layer 1: Shared Contracts & Core Event Bus / Persistence

## 1. Overview
Layer 1 forms the foundational contract and state backbone for **SARA** (Voice-first AI Action Agent for Indian Senior Citizens). It defines all domain types, action models, task contracts, event channels, and safe browser persistence.

In adherence to the **Scope Lock**, Layer 1 does not implement planners, action engines, adapters, voice synthesis, or domain UI, but provides the strictly-typed foundation they consume.

---

## 2. Exported API & Interfaces

### 2.1 Shared Types (`src/types/`)
- **`ActionType` (`action.ts`)**:
  - `CALL_CONTACT`, `WAIT_FOR_CALL_ENDED`, `PREPARE_WHATSAPP_MESSAGE`, `REQUEST_APPROVAL`, `SEND_WHATSAPP_MESSAGE`, `CAPTURE_PHOTO`, `PREVIEW_ATTACHMENT`, `REQUEST_EMAIL_APPROVAL`, `SEND_EMAIL`, `VERIFY_COMPLETION`.
- **`Task` & `TaskStatus` (`task.ts`)**:
  - `TaskStatus`: `"Pending" | "Running" | "AwaitingApproval" | "Completed" | "Failed" | "Cancelled"`
  - `Task`: Typed execution unit with `id`, `actionType`, `params`, `dependsOn`, `status`, `requiredPermissions`, `requiresApproval`, `retryPolicy`, `result`, `error`, `idempotencyKey`, and `timestamps`.
- **`Plan` & `Workflow` (`plan.ts`)**:
  - `Plan`: User intent decomposition into dependency-aware tasks with confidence scoring.
  - `Workflow`: Active execution instance with state tracking and lifecycle status.
- **`AppEvent` & `AppEventType` (`event.ts`)**:
  - Strongly-typed events including `CALL_STARTED`, `CALL_ENDED`, `APPROVAL_REQUESTED`, `APPROVAL_GRANTED`, `APPROVAL_DENIED`, `CONTACT_SELECTED`, `PHOTO_CAPTURED`, `TASK_STATUS_CHANGED`, `WORKFLOW_UPDATED`, etc., mapped to distinct payloads in `AppEventPayloadMap`.
- **`Adapter` & `AdapterMode` (`adapter.ts`)**:
  - `AdapterMode`: `"REAL" | "SIMULATED" | "UNAVAILABLE"`
  - `Adapter`: Generic interface with `id`, `mode`, `capabilities`, `execute(task)`, and `healthCheck()`.
- **`Contact` & `Language` (`common.ts`)**:
  - `Contact`: Kin/emergency contact schema with relationship tag (Son, Doctor, Neighbor) and quick-dial flag.
  - `Language`: Indic language codes (`en-IN`, `hi-IN`, `ta-IN`, `te-IN`, `bn-IN`, `mr-IN`) with localization metadata.
  - `UserSettings`: Senior-friendly defaults (high contrast, large text, speed, required approval).

### 2.2 Core Event Bus (`src/core/eventBus.ts`)
- **`EventBus` Class & `globalEventBus`**:
  - `subscribe(type, handler): () => void`: Type-safe subscription returning an unsubscribe callback.
  - `subscribeOnce(type, handler): () => void`: One-time listener auto-unsubscribing upon first trigger.
  - `subscribeAll(wildcardHandler): () => void`: Global listener for all events.
  - `unsubscribe(type, handler): void`: Explicit handler removal.
  - `publish(type, payload): AppEvent`: Dispatches typed event, notifies subscribers, and appends to bounded memory log.
  - `getEventLog()`: Read-only snapshot of events (capped at `maxLogSize` to prevent memory leaks).
  - `getEventsByType(type)`: Filtered event log queries.
  - `clearEventLog()` / `reset()`: Test and demo state cleanup.
  - **Error Isolation**: Listener exceptions are logged and caught so subsequent subscribers and publishers never crash.

### 2.3 Store & Persistence (`src/core/store/`)
- **`ISaraRepository` (`types.ts`)**:
  - Composed repository providing `workflows`, `settings`, `contacts`, and `clearDemoData()`.
- **`LocalStorageSaraRepository` (`localStorageRepository.ts`)**:
  - Browser `localStorage` implementation with SSR memory fallback (`MemoryStorage`).
  - **Versioned Keys**: Uses `sara_v1_workflows`, `sara_v1_settings`, and `sara_v1_contacts_overrides`.
  - **`safeJsonParse<T>()`**: Defensively parses JSON without throwing syntax errors on corrupt storage.
  - **`clearDemoData()`**: Purges workflows and mock contacts to restore a pristine demo sandbox, while preserving user settings.

---

## 3. Docker & Zero-Configuration Setup
- **`Dockerfile`**: Multi-stage production build running Next.js in standalone mode under a non-root `nextjs` user.
- **`docker-compose.yml`**:
  - Binds `3000:3000`.
  - Runs out of the box with zero required environment variables or `.env` files.
- **`.env.example`**: Documents optional LLM settings (`LLM_API_KEY`, `LLM_PROVIDER`) with placeholders only.

---

## 4. How to Test

### 4.1 Unit Tests
Run Vitest suite covering EventBus pub/sub, unsubscribe, one-time subscriptions, bounded logging, and Store repository CRUD:
```bash
npm test
```
Result: 2 test files, 21 passing unit tests.

### 4.2 Production Build
Verify TypeScript strict checks and Next.js standalone artifact generation:
```bash
npm run build
```

### 4.3 Docker Verification
```bash
docker compose up --build
```
Open `http://localhost:3000` to see the initial SARA home screen showing:
`SARA - Voice-first AI action agent for Indian senior citizens` with `DEMO MODE` badge.

---

## 5. Known Gaps & Forward Compatibility
- **Planner (Layer 2)**: Rule-based regex/intent classifier and plan generation are not yet attached.
- **Task Orchestrator (Layer 3)**: Execution engine linking tasks to adapters will be implemented in Layer 3.
- **Simulated Adapters (Layer 4)**: WhatsApp, Phone Call, and Camera adapters are defined as types only.
- Specific cross-layer architectural items are tracked in `docs/OPEN_QUESTIONS.md`.
