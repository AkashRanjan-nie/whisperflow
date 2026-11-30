import { describe, it, expect, beforeEach, vi } from "vitest";
import { EventBus } from "../src/core/eventBus";
import { createSaraRepository } from "../src/core/store";
import { ISaraRepository } from "../src/core/store/types";
import { ActionType } from "../src/types/action";
import { Adapter, AdapterHealth, AdapterResult } from "../src/types/adapter";
import { AppEventType } from "../src/types/event";
import { Plan } from "../src/types/plan";
import { Task } from "../src/types/task";
import {
  AdapterRegistry,
  WorkflowOrchestrator,
  PermissionDeniedError,
  NetworkFailureError,
} from "../src/engine";

// Memory storage for isolated tests
class TestMemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  key(index: number) {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
}

// Mock Adapters
class MockPhoneAdapter implements Adapter {
  readonly id = "mock_phone";
  readonly mode = "SIMULATED" as const;
  readonly capabilities = ["phone", "call"];
  public executeCalls: Task[] = [];

  async execute(task: Task): Promise<AdapterResult> {
    this.executeCalls.push(task);
    return {
      success: true,
      data: { callStatus: "connected", contact: task.params.contactName },
      simulated: true,
    };
  }

  async healthCheck(): Promise<AdapterHealth> {
    return { healthy: true, checkedAt: Date.now() };
  }
}

class MockWhatsAppAdapter implements Adapter {
  readonly id = "mock_whatsapp";
  readonly mode = "SIMULATED" as const;
  readonly capabilities = ["whatsapp"];
  public executeCalls: Task[] = [];

  async execute(task: Task): Promise<AdapterResult> {
    this.executeCalls.push(task);
    return {
      success: true,
      data: { messageId: "msg_123", sentTo: task.params.recipientName },
      simulated: true,
    };
  }

  async healthCheck(): Promise<AdapterHealth> {
    return { healthy: true, checkedAt: Date.now() };
  }
}

describe("Layer 3: Engine & Workflow Orchestrator", () => {
  let eventBus: EventBus;
  let storage: TestMemoryStorage;
  let repository: ISaraRepository;
  let registry: AdapterRegistry;
  let phoneAdapter: MockPhoneAdapter;
  let whatsappAdapter: MockWhatsAppAdapter;
  let orchestrator: WorkflowOrchestrator;

  beforeEach(() => {
    eventBus = new EventBus();
    storage = new TestMemoryStorage();
    repository = createSaraRepository(storage);
    registry = new AdapterRegistry();

    phoneAdapter = new MockPhoneAdapter();
    whatsappAdapter = new MockWhatsAppAdapter();

    registry.register(phoneAdapter);
    registry.register(whatsappAdapter);

    orchestrator = new WorkflowOrchestrator(registry, repository, eventBus);
  });

  describe("1. Dependency Ordering & Execution", () => {
    it("runs tasks only when all dependencies are Completed", async () => {
      const now = Date.now();
      const plan: Plan = {
        id: "plan_test_order",
        userGoal: "Call and send WhatsApp",
        createdAt: now,
        tasks: [
          {
            id: "task_call",
            actionType: ActionType.CALL_CONTACT,
            params: { contactName: "Ravi Sharma" },
            dependsOn: [],
            status: "Pending",
            requiredPermissions: ["PHONE_CALL"],
            requiresApproval: false,
            idempotencyKey: "idem_call_1",
            timestamps: { createdAt: now },
          },
          {
            id: "task_prep_wa",
            actionType: ActionType.PREPARE_WHATSAPP_MESSAGE,
            params: { recipientName: "Ravi Sharma", message: "Reached home" },
            dependsOn: ["task_call"],
            status: "Pending",
            requiredPermissions: ["WHATSAPP_ACCESS"],
            requiresApproval: false,
            idempotencyKey: "idem_wa_prep_1",
            timestamps: { createdAt: now },
          },
        ],
      };

      const wf = await orchestrator.startPlan(plan);

      // Wait a moment for microtasks to resolve
      await new Promise((r) => setTimeout(r, 50));

      const updated = await orchestrator.getWorkflow(wf.id);
      expect(updated).not.toBeNull();
      expect(updated?.tasks[0].status).toBe("Completed");
      expect(updated?.tasks[1].status).toBe("Completed");
      expect(phoneAdapter.executeCalls).toHaveLength(1);
      expect(whatsappAdapter.executeCalls).toHaveLength(1);
    });
  });

  describe("2. Event Gating (No setTimeout)", () => {
    it("WAIT_FOR_CALL_ENDED stays Pending/Running until CALL_ENDED event fires", async () => {
      const now = Date.now();
      const plan: Plan = {
        id: "plan_call_gating",
        userGoal: "Call and wait",
        createdAt: now,
        tasks: [
          {
            id: "t_call",
            actionType: ActionType.CALL_CONTACT,
            params: { contactName: "Ravi" },
            dependsOn: [],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_call",
            timestamps: { createdAt: now },
          },
          {
            id: "t_wait",
            actionType: ActionType.WAIT_FOR_CALL_ENDED,
            params: { contactName: "Ravi" },
            dependsOn: ["t_call"],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_wait",
            timestamps: { createdAt: now },
          },
          {
            id: "t_wa",
            actionType: ActionType.SEND_WHATSAPP_MESSAGE,
            params: { recipientName: "Ravi", message: "Call finished" },
            dependsOn: ["t_wait"],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: true,
            idempotencyKey: "idem_wa",
            timestamps: { createdAt: now },
          },
        ],
      };

      const wf = await orchestrator.startPlan(plan);
      await new Promise((r) => setTimeout(r, 30));

      let current = await orchestrator.getWorkflow(wf.id);
      expect(current?.tasks[0].status).toBe("Completed");
      expect(current?.tasks[1].status).toBe("Running"); // Awaiting event
      expect(current?.tasks[2].status).toBe("Pending"); // Blocked by t_wait

      // Now fire CALL_ENDED on EventBus
      eventBus.publish(AppEventType.CALL_ENDED, {
        contactId: "Ravi",
        durationSeconds: 120,
        callOutcome: "completed",
      });

      await new Promise((r) => setTimeout(r, 30));

      current = await orchestrator.getWorkflow(wf.id);
      expect(current?.tasks[1].status).toBe("Completed");
      expect(current?.tasks[2].status).toBe("Completed");
    });

    it("approval tasks stay in AwaitingApproval until APPROVAL_GRANTED arrives", async () => {
      const now = Date.now();
      const plan: Plan = {
        id: "plan_approval_gating",
        userGoal: "Approval test",
        createdAt: now,
        tasks: [
          {
            id: "t_appr",
            actionType: ActionType.REQUEST_APPROVAL,
            params: { summary: "Send message" },
            dependsOn: [],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_appr",
            timestamps: { createdAt: now },
          },
          {
            id: "t_send",
            actionType: ActionType.SEND_WHATSAPP_MESSAGE,
            params: { recipientName: "Ravi", message: "Approved message" },
            dependsOn: ["t_appr"],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: true,
            idempotencyKey: "idem_send",
            timestamps: { createdAt: now },
          },
        ],
      };

      const wf = await orchestrator.startPlan(plan);
      await new Promise((r) => setTimeout(r, 30));

      let current = await orchestrator.getWorkflow(wf.id);
      expect(current?.tasks[0].status).toBe("AwaitingApproval");
      expect(current?.tasks[1].status).toBe("Pending");
      expect(whatsappAdapter.executeCalls).toHaveLength(0);

      // Emit APPROVAL_GRANTED
      eventBus.publish(AppEventType.APPROVAL_GRANTED, {
        taskId: "t_appr",
        actionType: "REQUEST_APPROVAL",
        summary: "Send message",
        timestamp: Date.now(),
      });

      await new Promise((r) => setTimeout(r, 30));

      current = await orchestrator.getWorkflow(wf.id);
      expect(current?.tasks[0].status).toBe("Completed");
      expect(current?.tasks[1].status).toBe("Completed");
      expect(whatsappAdapter.executeCalls).toHaveLength(1);
    });
  });

  describe("3. Duplicate-Send Prevention (Idempotency)", () => {
    it("never re-runs a task that has already Completed", async () => {
      const now = Date.now();
      const plan: Plan = {
        id: "plan_idempotent",
        userGoal: "Single send",
        createdAt: now,
        tasks: [
          {
            id: "t_send_idem",
            actionType: ActionType.SEND_WHATSAPP_MESSAGE,
            params: { recipientName: "Ravi", message: "Once only" },
            dependsOn: [],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: true,
            idempotencyKey: "idem_unique_wa_1",
            timestamps: { createdAt: now },
          },
        ],
      };

      const wf = await orchestrator.startPlan(plan);
      await new Promise((r) => setTimeout(r, 30));

      expect(whatsappAdapter.executeCalls).toHaveLength(1);

      // Attempt to step the workflow again
      const context = (orchestrator as any).activeContexts.get(wf.id);
      await orchestrator.stepWorkflow(context);

      // Must remain exactly 1 execution
      expect(whatsappAdapter.executeCalls).toHaveLength(1);
    });
  });

  describe("4. Cancellation Mid-Run", () => {
    it("cancelWorkflow stops all future tasks immediately and cleans up listeners", async () => {
      const now = Date.now();
      const plan: Plan = {
        id: "plan_cancel_test",
        userGoal: "Cancel test",
        createdAt: now,
        tasks: [
          {
            id: "t_wait_cancel",
            actionType: ActionType.WAIT_FOR_CALL_ENDED,
            params: {},
            dependsOn: [],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_wait_c",
            timestamps: { createdAt: now },
          },
          {
            id: "t_wa_cancel",
            actionType: ActionType.SEND_WHATSAPP_MESSAGE,
            params: { recipientName: "Ravi", message: "Should not send" },
            dependsOn: ["t_wait_cancel"],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: true,
            idempotencyKey: "idem_wa_c",
            timestamps: { createdAt: now },
          },
        ],
      };

      const wf = await orchestrator.startPlan(plan);
      await new Promise((r) => setTimeout(r, 20));

      // Cancel workflow mid-run while waiting for call
      await orchestrator.cancelWorkflow(wf.id);

      const cancelledWf = await orchestrator.getWorkflow(wf.id);
      expect(cancelledWf?.status).toBe("Cancelled");
      expect(cancelledWf?.tasks[0].status).toBe("Cancelled");
      expect(cancelledWf?.tasks[1].status).toBe("Cancelled");

      // Even if CALL_ENDED event arrives later, nothing should execute
      eventBus.publish(AppEventType.CALL_ENDED, {
        contactId: "Ravi",
        durationSeconds: 10,
        callOutcome: "completed",
      });

      await new Promise((r) => setTimeout(r, 20));
      expect(whatsappAdapter.executeCalls).toHaveLength(0);
    });
  });

  describe("5. Pause and Resume", () => {
    it("pauses in-progress workflow and resumes on command", async () => {
      const now = Date.now();
      const plan: Plan = {
        id: "plan_pause_test",
        userGoal: "Pause test",
        createdAt: now,
        tasks: [
          {
            id: "t_1",
            actionType: ActionType.CALL_CONTACT,
            params: { contactName: "Doctor" },
            dependsOn: [],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_p_1",
            timestamps: { createdAt: now },
          },
          {
            id: "t_2",
            actionType: ActionType.PREPARE_WHATSAPP_MESSAGE,
            params: { recipientName: "Doctor", message: "Appointment" },
            dependsOn: ["t_1"],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_p_2",
            timestamps: { createdAt: now },
          },
        ],
      };

      const wf = await orchestrator.startPlan(plan);
      await orchestrator.pauseWorkflow(wf.id);

      const pausedWf = await orchestrator.getWorkflow(wf.id);
      expect(pausedWf?.status).toBe("Paused");

      // Resume
      await orchestrator.resumeWorkflow(wf.id);
      await new Promise((r) => setTimeout(r, 40));

      const resumedWf = await orchestrator.getWorkflow(wf.id);
      expect(resumedWf?.status).toBe("Completed");
    });
  });

  describe("6. Resume After Reload (Persistent State Restoration)", () => {
    it("restores workflow from repository after simulated browser refresh", async () => {
      const now = Date.now();
      const plan: Plan = {
        id: "plan_reload_test",
        userGoal: "Reload test",
        createdAt: now,
        tasks: [
          {
            id: "t_done",
            actionType: ActionType.CALL_CONTACT,
            params: { contactName: "Ravi" },
            dependsOn: [],
            status: "Completed", // Already completed prior to reload
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_done_1",
            timestamps: { createdAt: now, completedAt: now + 100 },
          },
          {
            id: "t_pending_after_reload",
            actionType: ActionType.PREPARE_WHATSAPP_MESSAGE,
            params: { recipientName: "Ravi", message: "Saved state" },
            dependsOn: ["t_done"],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_pending_1",
            timestamps: { createdAt: now },
          },
        ],
      };

      // 1. Save directly to repository simulating existing saved state
      await repository.workflows.save({
        id: "wf_reload_1",
        planId: plan.id,
        userGoal: plan.userGoal,
        tasks: plan.tasks,
        status: "InProgress",
        createdAt: now,
        updatedAt: now,
      });

      // 2. Instantiate a fresh orchestrator simulating page reload
      const newOrchestrator = new WorkflowOrchestrator(registry, repository, eventBus);

      // 3. Resume workflow
      await newOrchestrator.resumeWorkflow("wf_reload_1");
      await new Promise((r) => setTimeout(r, 50));

      const restored = await newOrchestrator.getWorkflow("wf_reload_1");
      expect(restored).not.toBeNull();
      expect(restored?.tasks[0].status).toBe("Completed");
      expect(restored?.tasks[1].status).toBe("Completed");
      expect(whatsappAdapter.executeCalls).toHaveLength(1);
    });
  });

  describe("7. Typed Error Handling", () => {
    it("constructs PermissionDeniedError and NetworkFailureError with safe alternatives", () => {
      const permErr = new PermissionDeniedError("CAMERA", "Take Selfie");
      expect(permErr.code).toBe("PERMISSION_DENIED");
      expect(permErr.suggestedSafeAlternative).toContain("prominent permission request prompt");

      const netErr = new NetworkFailureError("WhatsApp Service", true);
      expect(netErr.code).toBe("NETWORK_FAILURE");
      expect(netErr.suggestedSafeAlternative).toContain("Save action state locally in browser storage");
    });
  });
});
