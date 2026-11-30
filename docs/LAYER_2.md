# Layer 2: Intent Parsing & Plan Validation Engine (`src/planner/`)

## 1. Overview
Layer 2 implements SARA's intent understanding and plan generation engine. Operating under the **Scope Lock**, Layer 2 owns `src/planner/` and does not invoke adapters, execute tasks, or modify UI components.

It provides:
1. **Deterministic Multi-Lingual Intent Parsing**: Rule- and pattern-based extractor for Indian multilingual voice queries in English, Hindi (Devanagari), Hinglish, and Kannada (both Kannada script and romanized text).
2. **Clarification System**: Generates polite, plain-language clarification questions for Indian seniors instead of hallucinating missing parameters.
3. **Deterministic Plan Construction**: Generates sequential dependency-aware tasks obeying the strict 10-step sequence:
   `CALL_CONTACT → WAIT_FOR_CALL_ENDED → PREPARE_WHATSAPP_MESSAGE → REQUEST_APPROVAL → SEND_WHATSAPP_MESSAGE → CAPTURE_PHOTO → PREVIEW_ATTACHMENT → REQUEST_EMAIL_APPROVAL → SEND_EMAIL → VERIFY_COMPLETION`.
4. **Zod Plan Validation**: Rejects malformed schemas, unknown action types, missing dependencies, circular cycles, and unapproved sensitive execution tasks.
5. **Plan Correction**: Strictly updates `Pending` tasks while preserving `Completed` or running actions.
6. **Optional LLM Extractor Interface**: Fallback-safe interface that returns `"key_not_set"` when no API key is provided, ensuring zero external network dependencies out-of-the-box.

---

## 2. Exported API Reference

### 2.1 Intent Parsing (`src/planner/intentParser.ts`)
```typescript
function parseIntent(
  transcript: string,
  preferredLanguage?: SupportedLanguage,
  context?: ConversationContext
): IntentParseResult
```
- **Languages Supported**:
  - `en`: e.g. *"Call Ravi Sharma. After the call ends, WhatsApp him that I reached home. Then take a selfie and email it to Surbhi."*
  - `hi` (Devanagari): e.g. *"रवि शर्मा को फोन करो। फोन कटने के बाद, उसे व्हाट्सएप करो कि मैं घर पहुंच गया। फिर एक सेल्फी लो और सुरभि को ईमेल करो।"*
  - `hinglish`: e.g. *"Ravi Sharma ko call karo. Call katne ke baad, usko WhatsApp karo ki main ghar pahunch gaya. Fir ek selfie lo aur Surbhi ko email kardo."*
  - `kn` (Kannada script & romanized): e.g. *"ರವಿ ಶರ್ಮಗೆ ಕರೆ ಮಾಡಿ..."* / *"Ravi Sharmage call madi. Call mugida nantara, nanu manege talupide anta avarige WhatsApp madi. Aamele selfie tegedu Surbhige email madi."*
- **Context Awareness**: Resolves pronoun references (`him`, `usko`, `avarige`) to the active call contact or previous conversation context.
- **Clarification Handlers**:
  - Missing contact: `"Who would you like me to call? Please say the name."` / `"आप किसे कॉल करना चाहते हैं?"` / `"ನೀವು ಯಾರಿಗೆ ಕರೆ ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?"`
  - Missing WhatsApp message: `"What message would you like to WhatsApp?"` / `"व्हाट्सएप पर क्या संदेश भेजना है?"`
  - Missing email recipient: `"Who should I email this to?"`
  - Low confidence / unrecognized query: Returns `status: "low_confidence"` with a courteous options prompt.

### 2.2 Plan Builder (`src/planner/planBuilder.ts`)
```typescript
function buildPlan(intent: ParsedIntent): Plan
```
- Produces sequential tasks following the exact dependency chain:
  1. `CALL_CONTACT` (`dependsOn: []`, permissions: `["PHONE_CALL"]`)
  2. `WAIT_FOR_CALL_ENDED` (`dependsOn: [callTaskId]`)
  3. `PREPARE_WHATSAPP_MESSAGE` (`dependsOn: [waitCallTaskId]`, permissions: `["WHATSAPP_ACCESS"]`)
  4. `REQUEST_APPROVAL` (`dependsOn: [prepWaTaskId]`)
  5. `SEND_WHATSAPP_MESSAGE` (`dependsOn: [reqApprTaskId]`, `requiresApproval: true`, permissions: `["WHATSAPP_SEND"]`)
  6. `CAPTURE_PHOTO` (`dependsOn: [sendWaTaskId]`, permissions: `["CAMERA"]`)
  7. `PREVIEW_ATTACHMENT` (`dependsOn: [capturePhotoTaskId]`)
  8. `REQUEST_EMAIL_APPROVAL` (`dependsOn: [previewTaskId]`)
  9. `SEND_EMAIL` (`dependsOn: [reqEmailApprTaskId]`, `requiresApproval: true`, permissions: `["EMAIL_SEND"]`)
  10. `VERIFY_COMPLETION` (`dependsOn: [sendEmailTaskId]`)
- Assigns unique, reproducible idempotency keys (`idem_<action>_<target>_<hash>`) to each task.

### 2.3 Plan Validator (`src/planner/planValidator.ts`)
```typescript
function validatePlan(plan: unknown): PlanValidationResult
```
- Schema validation via `zod`.
- Rejects unknown action types with code `UNKNOWN_ACTION_TYPE`.
- Rejects missing task IDs with code `MISSING_DEPENDENCY`.
- Rejects circular loops via DFS cycle detection with code `DEPENDENCY_CYCLE`.
- Enforces safety invariants: `SEND_WHATSAPP_MESSAGE` and `SEND_EMAIL` must have `requiresApproval === true` and depend transitively on an upstream approval request task (`MISSING_UPSTREAM_APPROVAL`).

### 2.4 Plan Correction (`src/planner/correction.ts`)
```typescript
function applyCorrection(plan: Plan, correctionText: string): Plan
```
- **Pending-Only Invariant**: Modifies parameters (`message`, `recipientName`, `contactName`) only for tasks in `Pending` status.
- Tasks in `Completed`, `Running`, or `Failed` status are never mutated.
- Handles user cancellation requests (e.g. *"Don't take photo"* / *"फोटो मत लो"*) by marking pending photo/email sub-tasks as `"Cancelled"`.

### 2.5 Optional LLM Extractor (`src/planner/llmExtractor.ts`)
```typescript
interface ILLMExtractor {
  extractPlan(transcript: string, language?: string): Promise<LLMExtractResult>;
  isAvailable(): boolean;
}
```
- Safe fallback when `LLM_API_KEY` is undefined: returns `{ status: "key_not_set" }`.
- When an LLM output is received, it is treated as untrusted and strictly validated with `validatePlan` before returning.

---

## 3. How to Test

### 3.1 Run All Unit Tests
```bash
npm test
```
**Test Results**: 3 test files, 37 passing unit tests.
- `tests/planner.test.ts` (16 tests): Covers English, Hindi, Hinglish, Kannada (script & romanized), missing entities, low confidence, 10-step chain, cycle rejection, approval requirements, pending-only corrections, and LLM extractor interface.
- `tests/eventBus.test.ts` (8 tests): Layer 1 event bus verification.
- `tests/store.test.ts` (13 tests): Layer 1 store verification.

### 3.2 Verify Production Build
```bash
npm run build
```

---

## 4. Known Gaps & Forward Compatibility
- **Layer 3 (Engine)**: The execution orchestrator will subscribe to the event bus and step through `Plan.tasks` according to their dependency graph.
- **Layer 4 (Adapters)**: Simulated execution adapters for WhatsApp, Camera, and Phone Call will consume the parameters generated in this layer.
