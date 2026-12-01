# SARA: Voice-First AI Action Agent for Indian Senior Citizens (60+)

> **SARA** (Senior Assistance & Reliable Actions) is a voice-first AI action agent designed specifically for Indian senior citizens. It bridges the digital divide by transforming natural, spoken multi-lingual commands (English, Hindi, Hinglish, Kannada) into verified, safe multi-step actions across phone calls, WhatsApp messages, selfies, and emails—with strict human-in-the-loop safety gates.

---

## 1. Run it (For Non-Developers & Evaluators)

You do **not** need Node.js, API keys, or a `.env` file to run SARA.

1. **Install Docker Desktop** from [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop/) and open it so that Docker is running.
2. **Download the project and open its folder** in a terminal (PowerShell or Terminal):
   ```bash
   git clone <repo-url>
   cd <folder-name>
   ```
   *(For example, if cloning this repository: `git clone https://github.com/gurpreetk2202/Sara-AI-Assistant-.git` and `cd Sara-AI-Assistant-`.)*
3. **Start SARA with one command**:
   ```bash
   docker compose up --build
   ```
   Wait until you see the server ready on port `3000`.
4. **Open SARA in your browser**:
   - Main Senior Home Screen: **[http://localhost:3000](http://localhost:3000)**
   - Read-only Developer Panel: **[http://localhost:3000/dev](http://localhost:3000/dev)**
5. **How to stop SARA**:
   Press `Ctrl + C` in the terminal, or run:
   ```bash
   docker compose down
   ```

> **Note:** Camera and microphone features work best in **Google Chrome** on `http://localhost:3000` (if camera/mic permissions are unavailable or denied, SARA automatically provides a demo camera and editable text fallback). All external actions (phone calls, WhatsApp messages, and emails) run safely in **DEMO MODE** and are clearly labelled as simulated—nothing real is ever dialed or sent.

### Running Locally without Docker (Developers)
```bash
# Install dependencies cleanly from lockfile
npm ci

# Build production bundle
npm run build

# Start standalone production server
node .next/standalone/server.js
```

---

## 2. Key Architecture & The 10-Step Sequential Flow

SARA implements an explicit dependency state machine. When a senior gives a complex multi-task instruction:

> *"Call Ravi Sharma. After the call ends, WhatsApp him that I reached home. Then take a selfie and email it to Surbhi."*

SARA executes the 10-step sequence with strict safety invariants:
1. **`CALL_CONTACT`**: Initiates simulated phone call to Ravi Sharma.
2. **`WAIT_FOR_CALL_ENDED`**: Gates on the real `CALL_ENDED` event emitted by the phone dialer. **Zero `setTimeout` guesswork.**
3. **`PREPARE_WHATSAPP_MESSAGE`**: Composes the text draft (`"I reached home safely"`).
4. **`REQUEST_APPROVAL`**: Prompts the senior safety modal.
5. **`SEND_WHATSAPP_MESSAGE`**: `requiresApproval = true`. Transmits message only upon explicit senior approval.
6. **`CAPTURE_PHOTO`**: Accesses real webcam stream (`getUserMedia`) or senior demo camera fallback.
7. **`PREVIEW_ATTACHMENT`**: Displays photo preview with retake and confirmation options.
8. **`REQUEST_EMAIL_APPROVAL`**: Prompts senior verification of recipient, subject, and image.
9. **`SEND_EMAIL`**: `requiresApproval = true`. Dispatches email to simulated sandbox.
10. **`VERIFY_COMPLETION`**: Verifies all task results and transitions workflow to `Completed`.

---

## 3. REAL vs. SIMULATED Integration Modes

To prevent accidental real phone charges, unsolicited SMS fees, or unintended message transmissions during testing and hackathon judging, SARA enforces a strict boundary between real hardware and simulated external APIs:

| Integration / Adapter | Mode | Behavior & Safeguards |
| :--- | :--- | :--- |
| **Microphone & Speech** | **REAL** | Web Speech API (`SpeechRecognition`, `SpeechSynthesis`). Zero audio stored on servers. |
| **Camera Viewfinder** | **REAL / SIMULATED** | **REAL** if webcam permissions granted; falls back to **SIMULATED** senior SVG selfie / photo upload if unavailable. |
| **Phone Calls** | **SIMULATED** | Launches simulated calling interface with timer and "End Call" button that publishes `CALL_ENDED`. Never initiates real PSTN calls. |
| **WhatsApp Messenger** | **SIMULATED** | Realistic WhatsApp chat sandbox. Messages labelled `(Simulated Sent)` and `(Simulated Delivered)`. |
| **Email Client** | **SIMULATED** | Renders outgoing message preview with photo attachment. Never sends live SMTP packets. |
| **Contacts Directory** | **SIMULATED** | Pre-seeded with realistic Indian contacts including duplicate names (`Ravi Sharma` Son vs Accountant) for disambiguation. |

---

## 4. Five Runnable Demo Scenarios (Layer 9)

Evaluators can run any of the five built-in scenarios directly from the Home screen or via unit tests:

- **Scenario A: Full 4-in-1 Workflow**: End-to-end phone call $\rightarrow$ WhatsApp message $\rightarrow$ selfie capture $\rightarrow$ email delivery.
- **Scenario B: Duplicate Contact & Clarification**: Senior asks to *"Call Ravi"*. SARA detects multiple matches (Son in Delhi vs Accountant in Mumbai) and prompts senior to select the correct person.
- **Scenario C: Misheard Instruction & In-Flight Correction**: Demonstrates polite clarification prompts for unclear speech, and shows that in-flight user corrections update **only Pending tasks** while preserving already completed actions.
- **Scenario D: Network Failure & Safe Retry**: Injects a transient network drop during messaging, recovers via automatic retry policy, and enforces strict idempotency keys to ensure **zero duplicate sends**.
- **Scenario E: Senior Cancellation Mid-Workflow**: Senior taps *"Stop / Cancel"* during an active task; all remaining downstream actions halt immediately and active listeners are cleaned up.

---

## 5. Developer Inspection Panel (`/dev`)

Engineers and evaluators can inspect SARA's internal agent execution pipeline at **`http://localhost:3000/dev`**:
- **Parsed Intent & Plan Hierarchy**: Real-time inspection of active tasks and states.
- **Current Task & Idempotency Key**: Displays active operation parameters and execution results.
- **Live EventBus Audit Log**: Displays real-time events published across layers.
- **PII Masking**: Automatically redacts personal data (phone numbers, emails, surnames) to ensure senior privacy even in developer consoles.

---

## 6. Testing & Quality Assurance

SARA includes a comprehensive Vitest test suite covering all 10 architectural layers:

```bash
npm test
```
**Test Results**: 11 test suites, **98 passed unit tests (0 failures)**.

---

## 7. Known Limitations & Constraints

- **Simulated External APIs**: Phone dialing, WhatsApp messaging, and SMTP emails are intentionally simulated to protect senior safety and prevent costs.
- **Web Speech Multilingual Coverage**: Hindi and Kannada speech recognition require browser Web Speech API support (Google Chrome recommended). In unsupported browsers, SARA provides an instant text input fallback.
- **No Remote Database**: Persistence is implemented on browser `localStorage` behind an `ISaraRepository` abstraction.
