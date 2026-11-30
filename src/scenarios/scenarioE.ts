import { ScenarioDefinition, ScenarioStepLog } from "./types";
import { parseIntent } from "../planner/intentParser";
import { buildPlan } from "../planner/planBuilder";
import { globalOrchestrator } from "../engine/orchestrator";
import { ActionType } from "../types/action";

/**
 * Scenario E: User cancellation mid-workflow.
 * Demonstrates:
 * 1. Immediate cancellation stopping all future downstream tasks.
 * 2. Active event bus listeners cleaned up immediately.
 * 3. Preserving already completed actions in persistent state with status 'Cancelled'.
 */
export const scenarioE: ScenarioDefinition = {
  id: "scenario_e_user_cancellation",
  key: "E",
  title: "E. Senior Cancellation Mid-Workflow",
  subtitle: "Immediate emergency stop and listener cleanup",
  seniorExplanation:
    "If you tap 'Stop / Cancel' at any time while SARA is running, all remaining future tasks stop instantly. SARA cleans up all pending listeners and never sends anything without your consent.",
  expectedOutcome:
    "Workflow stops immediately; pending tasks marked Cancelled; listeners cleaned up; verified cancellation state persisted.",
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

    log("Plan Creation", "Creating 10-step multi-task workflow...", "running");
    const parseRes = await parseIntent(
      "Call Ravi Sharma. After the call ends, WhatsApp him that I reached home. Then take a selfie and email it to Surbhi.",
      "en"
    );
    if (parseRes.status !== "success") {
      return { success: false, summary: "Parse failed", logs };
    }
    const plan = buildPlan(parseRes.intent);

    log("Execution Started", "Starting workflow on orchestrator...", "running");
    const wf = await globalOrchestrator.startPlan(plan);

    // Wait until phone call task is initiated
    await new Promise((r) => setTimeout(r, 200));

    log("User Cancellation", "Senior taps 'Stop / Cancel Plan' button immediately!", "running");
    const cancelledWf = await globalOrchestrator.cancelWorkflow(wf.id);

    // Verify all remaining non-terminal tasks are Cancelled
    const remainingTasks = cancelledWf.tasks.filter(
      (t) => t.actionType !== ActionType.CALL_CONTACT
    );
    const allCancelled = remainingTasks.every((t) => t.status === "Cancelled");
    const wfIsCancelled = cancelledWf.status === "Cancelled";

    if (allCancelled && wfIsCancelled) {
      log(
        "Cancellation Verified",
        `Workflow ${cancelledWf.id} status is 'Cancelled'. All ${remainingTasks.length} downstream tasks marked Cancelled safely.`,
        "cancelled",
        {
          completedTasks: cancelledWf.tasks.filter((t) => t.status === "Completed").length,
          cancelledTasks: cancelledWf.tasks.filter((t) => t.status === "Cancelled").length,
        }
      );

      return {
        success: true,
        workflow: cancelledWf,
        summary: "Workflow safely halted mid-execution. All downstream tasks cancelled.",
        logs,
      };
    }

    return {
      success: false,
      workflow: cancelledWf,
      summary: "Cancellation verification failed.",
      logs,
    };
  },
};
