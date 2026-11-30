import { ScenarioDefinition, ScenarioStepLog } from "./types";
import { parseIntent } from "../planner/intentParser";
import { buildPlan } from "../planner/planBuilder";
import { applyCorrection } from "../planner/correction";
import { ActionType } from "../types/action";

/**
 * Scenario C: Misheard instruction (low confidence) and correction.
 * Demonstrates:
 * 1. Low confidence detection prompting senior to repeat.
 * 2. Correction applied strictly to Pending tasks without mutating completed/running actions.
 */
export const scenarioC: ScenarioDefinition = {
  id: "scenario_c_misheard_correction",
  key: "C",
  title: "C. Low Confidence Handling & In-Flight Correction",
  subtitle: "Safeguard against misheard audio and pending-only edits",
  seniorExplanation:
    "If background noise or mumbling makes your voice unclear, SARA asks you politely to repeat. If you change your mind ('change WhatsApp message to I will be late 10 mins'), SARA updates ONLY the un-sent message.",
  expectedOutcome:
    "Low confidence flags clarification prompt; correction updates only Pending tasks and preserves Completed tasks.",
  run: async (onProgress) => {
    const logs: ScenarioStepLog[] = [];
    const log = (
      stage: string,
      description: string,
      status: ScenarioStepLog["status"],
      metadata?: Record<string, unknown>
    ) => {
      const entry: ScenarioStepLog = { timestamp: Date.now(), stage, description, status, metadata };
      logs.push(entry);
      onProgress(entry);
    };

    // 1. Simulating misheard / gibberish speech
    const noisyTranscript = "kjlhsdf mumble call errr";
    log("Voice Audio Input", `Senior speech received with low audio clarity: "${noisyTranscript}"`, "running");

    const parseResult = await parseIntent(noisyTranscript, "en");
    if ("needsClarification" in parseResult && parseResult.needsClarification) {
      log(
        "Low Confidence Gating",
        `SARA asks for clarification: "${parseResult.clarificationQuestion}"`,
        "recovered"
      );
    }

    // 2. Clear speech provided
    const clearTranscript = "Call Ravi Sharma and WhatsApp him that I reached home.";
    log("Voice Recovery", `Senior repeats clearly: "${clearTranscript}"`, "running");
    const parseRes = await parseIntent(clearTranscript, "en");
    if (parseRes.status !== "success") {
      return { success: false, summary: "Parse failed", logs };
    }
    const plan = buildPlan(parseRes.intent);

    // Simulate task 0 (CALL_CONTACT) being Completed
    plan.tasks[0].status = "Completed";
    log("Task Execution", "Step 1 (CALL_CONTACT) has already COMPLETED.", "completed");

    // 3. Senior issues in-flight correction
    const correctionText = "Change message to I am reaching in 10 minutes";
    log("User Correction", `Senior interrupts: "${correctionText}"`, "running");

    const updatedPlan = applyCorrection(plan, correctionText);

    // Verify task 0 was NOT mutated
    const callTask = updatedPlan.tasks[0];
    const waPrepTask = updatedPlan.tasks.find(
      (t) => t.actionType === ActionType.PREPARE_WHATSAPP_MESSAGE
    );
    const waSendTask = updatedPlan.tasks.find(
      (t) => t.actionType === ActionType.SEND_WHATSAPP_MESSAGE
    );

    const callUnmodified = callTask.status === "Completed";
    const waMessageUpdated =
      waPrepTask?.params?.message === "I am reaching in 10 minutes" &&
      waSendTask?.params?.message === "I am reaching in 10 minutes";

    if (callUnmodified && waMessageUpdated) {
      log(
        "Safety Invariant Verified",
        "Completed call was PRESERVED. Pending WhatsApp message was UPDATED safely to 'I am reaching in 10 minutes'.",
        "completed",
        {
          completedTaskRetained: callTask.actionType,
          updatedMessage: waSendTask?.params?.message,
        }
      );

      return {
        success: true,
        summary:
          "Low confidence handled with polite repetition. In-flight correction modified Pending tasks only.",
        logs,
      };
    }

    return {
      success: false,
      summary: "Correction invariant check failed.",
      logs,
    };
  },
};
