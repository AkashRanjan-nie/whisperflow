import { ScenarioDefinition, ScenarioStepLog } from "./types";
import { parseIntent } from "../planner/intentParser";
import { buildPlan } from "../planner/planBuilder";
import { validatePlan } from "../planner/planValidator";
import { globalOrchestrator } from "../engine/orchestrator";
import { globalEventBus } from "../core/eventBus";
import { AppEventType } from "../types/event";
import { ActionType } from "../types/action";

/**
 * Scenario A: Full phone → WhatsApp → selfie → email workflow.
 * Full 10-step dependency chain execution with approval gates and event progression.
 */
export const scenarioA: ScenarioDefinition = {
  id: "scenario_a_full_flow",
  key: "A",
  title: "A. Full 4-in-1 Workflow (Phone → WhatsApp → Selfie → Email)",
  subtitle: "Full end-to-end multi-task senior sequence",
  seniorExplanation:
    "SARA calls your son Ravi, waits for you to finish talking, prepares a WhatsApp message that you reached home, asks for your permission, takes a selfie, previews it, and emails it to Surbhi.",
  expectedOutcome:
    "All 10 steps complete sequentially with 2 explicit senior approvals and zero dropped dependencies.",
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

    log("Intent Parsing", "Parsing spoken multi-task instruction...", "running");
    const transcript =
      "Call Ravi Sharma. After the call ends, WhatsApp him that I reached home. Then take a selfie and email it to Surbhi.";
    const parseResult = await parseIntent(transcript, "en");
    if (parseResult.status !== "success") {
      log("Intent Parsing", "Could not parse multi-task intent", "failed");
      return { success: false, summary: "Parse failed", logs };
    }

    log("Plan Building", "Building strict 10-step sequential plan...", "running");
    const plan = buildPlan(parseResult.intent);
    const validation = validatePlan(plan);
    if (!validation.valid) {
      log("Plan Validation", `Validation failed: ${validation.errors.join(", ")}`, "failed");
      return { success: false, summary: "Plan failed validation", logs };
    }
    log("Plan Validation", "Plan verified with Zod: dependencies and approvals checked", "completed");

    // Start Orchestrator
    log("Orchestrator", "Initiating workflow execution on engine...", "running");
    const wf = await globalOrchestrator.startPlan(plan);

    // Auto-resolve approval and call events for runnable demo testing
    const unsub = globalOrchestrator.onEngineEvent((evt) => {
      if (evt.type === "TASK_STARTED" && evt.actionType === ActionType.WAIT_FOR_CALL_ENDED) {
        log("Call Screen", "Simulated phone call in progress. Senior hanging up...", "running");
        setTimeout(() => {
          globalEventBus.publish(AppEventType.CALL_ENDED, {
            contactId: "Ravi Sharma",
            durationSeconds: 15,
            callOutcome: "completed",
          });
          log("Call Ended", "CALL_ENDED published to event bus. Resuming plan.", "completed");
        }, 100);
      } else if (evt.type === "TASK_AWAITING_APPROVAL") {
        log(
          "Safety Approval",
          `Senior approval requested for ${evt.actionType}. Granting approval...`,
          "running"
        );
        setTimeout(() => {
          globalEventBus.publish(AppEventType.APPROVAL_GRANTED, {
            taskId: evt.taskId!,
            actionType: evt.actionType || "ACTION",
            summary: "Approved in runnable scenario",
            timestamp: Date.now(),
          });
          log("Approval Granted", `Approved ${evt.actionType} via safety gate`, "completed");
        }, 100);
      } else if (evt.type === "TASK_COMPLETED") {
        log("Step Completed", `Step ${evt.actionType} finished verified`, "completed");
      }
    });

    // Wait until completed or timeout
    const maxWaitMs = 6000;
    const start = Date.now();
    while (Date.now() - start < maxWaitMs) {
      const current = globalOrchestrator.getActiveWorkflow(wf.id);
      if (current && (current.status === "Completed" || current.status === "Failed")) {
        unsub();
        log(
          "Workflow Finalized",
          `Scenario A finished with status: ${current.status}`,
          current.status === "Completed" ? "completed" : "failed"
        );
        return {
          success: current.status === "Completed",
          workflow: current,
          summary: "Full 10-step flow executed end-to-end safely.",
          logs,
        };
      }
      await new Promise((r) => setTimeout(r, 100));
    }

    unsub();
    const current = globalOrchestrator.getActiveWorkflow(wf.id) || wf;
    return {
      success: current.status === "Completed",
      workflow: current,
      summary: "Completed Scenario A execution.",
      logs,
    };
  },
};
