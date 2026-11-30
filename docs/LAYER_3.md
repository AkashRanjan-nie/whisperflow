# Layer 3: Task Orchestration & Execution Engine (`src/engine/`)

## 1. Overview
Layer 3 implements SARA's task orchestration engine. Following the **Scope Lock**, Layer 3 owns `src/engine/` and communicates with the outside world exclusively via:
- **Plans** passed from Layer 2 (`src/planner/`).
- **Events** published to and subscribed from Layer 1's `EventBus` (`src/core/eventBus.ts`).
- **Persistence** saved to Layer 1's `ISaraRepository` (`src/core/store/`).
- **Adapters** invoked exclusively through the typed `Adapter` interface (`src/types/adapter.ts`).

No real device adapters, UI screens, or speech synthesis are implemented in this layer.

---

## 2. Exported Architecture & Components

### 2.1 Workflow Orchestrator (`src/engine/orchestrator.ts`)
```typescript
class WorkflowOrchestrator {
  startPlan(plan: Plan): Promise<Workflow>;
  stepWorkflow(context: ExecutionContext): Promise<void>;
  pauseWorkflow(workflowId: string): Promise<Workflow>;
  resumeWorkflow(workflowId: string): Promise<Workflow>;
  cancelWorkflow(workflowId: string): Promise<Workflow>;
  getWorkflow(workflowId: string): Promise<Workflow | null>;
  onEngineEvent(listener: EngineEventListener): () => void;
}
```
- **Strict Dependency Resolution**: Evaluates `task.dependsOn`. A task runs only when **all** predecessor tasks have achieved `status === "Completed"`.
- **Explicit Finite State Machine**:
  - `Pending` $\rightarrow$ `Running` | `AwaitingApproval` | `Cancelled`
  - `Running` $\rightarrow$ `Completed` | `Failed` | `Cancelled` | `AwaitingApproval`
  - `AwaitingApproval` $\rightarrow$ `Completed` | `Cancelled` | `Running`
  - `Completed` (Terminal state)
  - `Cancelled` (Terminal state)
  - `Failed` (Terminal unless explicit retry reset)
  - Illegal state transitions throw a typed `EngineError` (`ILLEGAL_STATE_TRANSITION`).

### 2.2 Event Gating (Zero `setTimeout`)
- **`WAIT_FOR_CALL_ENDED`**:
  - Gated strictly by the event bus. When reached, task transitions to `Running` and subscribes to `AppEventType.CALL_ENDED`.
  - It remains awaiting indefinitely without timeouts until the real/simulated call termination event is published.
  - Upon arrival of `CALL_ENDED`, the listener unsubscribes, records `task.result = evt.payload`, marks the task `Completed`, and triggers the next step in the dependency chain.
- **`REQUEST_APPROVAL` & `REQUEST_EMAIL_APPROVAL`**:
  - Transitions to `status === "AwaitingApproval"` and emits `AppEventType.APPROVAL_REQUESTED`.
  - Subscribes to `AppEventType.APPROVAL_GRANTED` and `AppEventType.APPROVAL_DENIED`.
  - If granted: transitions to `Completed`, moving the workflow back to `InProgress`.
  - If denied: transitions to `Cancelled`, cascading cancellation down to the dependent sending task.

### 2.3 Adapter Registry & Action Dispatcher (`src/engine/registry.ts`, `src/engine/dispatcher.ts`)
- **`AdapterRegistry`**:
  - Registers adapters implementing `Adapter` (`id, mode, capabilities, execute(task), healthCheck()`).
  - Auto-maps capabilities to action types (e.g. `"phone"`, `"whatsapp"`, `"camera"`, `"email"`).
- **`ActionDispatcher`**:
  - Resolves the adapter for `task.actionType` or raises `AdapterNotFoundError`.
  - Enforces `retryPolicy` (`maxRetries`, `backoffMs`).
  - **Strict Verification**: Evaluates `adapter.execute(task)`. The response must be an object with `success: true`. Malformed or non-success responses are rejected as `UnverifiedResultError` and marked `Failed`.

### 2.4 Idempotency & Duplicate-Send Prevention
- Maintains an in-memory and persistent set of executed idempotency keys (`executedIdempotencyKeys`).
- A task whose idempotency key has already reached `Completed` will never invoke `adapter.execute()` a second time.

### 2.5 Cancellation & Pause/Resume
- **`cancelWorkflow(workflowId)`**:
  - Immediately unsubscribes all active EventBus listeners (e.g. pending call or approval listeners).
  - Transitions all pending, running, or awaiting tasks to `"Cancelled"`.
  - Sets workflow status to `"Cancelled"` and persists the state.
- **`pauseWorkflow(workflowId)` / `resumeWorkflow(workflowId)`**:
  - Pauses execution of pending tasks.
  - On `resumeWorkflow()`, reloads state from repository, re-binds listeners for awaiting tasks, and steps through eligible pending tasks.

### 2.6 Persistence & Interruption Recovery
- After every task and workflow state transition, `saraRepository.workflows.save()` is called.
- In the event of a page reload or crash, `resumeWorkflow(workflowId)` restores the workflow from `localStorage`, registers already-completed idempotency keys, re-attaches active event listeners, and resumes execution seamlessly.

### 2.7 Typed Error System (`src/engine/errors.ts`)
- **`PermissionDeniedError`**: Includes permission name and `suggestedSafeAlternative` (e.g. saving draft locally and prompting senior with accessible instructions).
- **`NetworkFailureError`**: Includes service name and `suggestedSafeAlternative` (e.g. queueing locally or suggesting direct network call).
- **`AdapterNotFoundError`**: Details missing capability and suggests demo fallback.
- **`UnverifiedResultError`**: Details verification failure and recommends safe retry without data loss.

---

## 3. How to Test

### 3.1 Run Unit Tests
```bash
npm test
```
**Test Results**: 4 test files, 45 passing unit tests.
- `tests/engine.test.ts` (8 tests):
  - Dependency ordering & sequential execution.
  - Event gating without timeouts for `WAIT_FOR_CALL_ENDED` and `REQUEST_APPROVAL`.
  - Duplicate-send prevention via idempotency keys.
  - Cancellation mid-run with listener cleanup.
  - Pause and resume workflow support.
  - Resumption from persistent repository after simulated page refresh.
  - Typed error construction with safe alternative recommendations.

### 3.2 Production Build Verification
```bash
npm run build
```
Confirms strict TypeScript compilation, standalone output bundle generation, and zero linting errors.

---

## 4. Known Gaps & Forward Compatibility
- **Layer 4 (Adapters)**: Real integration adapters (Simulated WhatsApp Sandbox, WebRTC/tel phone launcher, HTML5 Camera capture, Email client) will be registered into `AdapterRegistry`.
- **Layer 7 (UI Screens)**: UI screens and buttons will invoke `orchestrator.startPlan()`, `cancelWorkflow()`, `pauseWorkflow()`, and display live step progress via `onEngineEvent()`.
