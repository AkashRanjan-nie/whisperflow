import { EventBus, globalEventBus } from "../core/eventBus";
import { ISaraRepository, saraRepository } from "../core/store";
import { ActionType } from "../types/action";
import { AppEventType } from "../types/event";
import { Plan, Workflow } from "../types/plan";
import { Task, TaskStatus } from "../types/task";
import { ActionDispatcher } from "./dispatcher";
import { EngineError } from "./errors";
import { AdapterRegistry, globalAdapterRegistry } from "./registry";
import {
  EngineEvent,
  EngineEventListener,
  EngineEventType,
  ExecutionContext,
  ExtendedWorkflowStatus,
} from "./types";

const LEGAL_TASK_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  Pending: ["Running", "AwaitingApproval", "Cancelled"],
  Running: ["Completed", "Failed", "Cancelled", "AwaitingApproval"],
  AwaitingApproval: ["Completed", "Cancelled", "Running"],
  Completed: [], // Terminal
  Failed: ["Pending"], // Only upon retry reset
  Cancelled: [], // Terminal
};

export class WorkflowOrchestrator {
  private registry: AdapterRegistry;
  private repository: ISaraRepository;
  private eventBus: EventBus;
  private dispatcher: ActionDispatcher;
  private activeContexts: Map<string, ExecutionContext> = new Map();
  private executedIdempotencyKeys: Set<string> = new Set();
  private engineListeners: Set<EngineEventListener> = new Set();

  constructor(
    registry?: AdapterRegistry,
    repository?: ISaraRepository,
    eventBus?: EventBus
  ) {
    this.registry = registry ?? globalAdapterRegistry;
    this.repository = repository ?? saraRepository;
    this.eventBus = eventBus ?? globalEventBus;
    this.dispatcher = new ActionDispatcher(this.registry);
  }

  public onEngineEvent(listener: EngineEventListener): () => void {
    this.engineListeners.add(listener);
    return () => {
      this.engineListeners.delete(listener);
    };
  }

  /**
   * Return the in-memory execution context workflow by ID, or the most recent active one.
   */
  public getActiveWorkflow(workflowId?: string): Workflow | null {
    if (workflowId) {
      return this.activeContexts.get(workflowId)?.workflow ?? null;
    }
    const contexts = Array.from(this.activeContexts.values());
    return contexts.length > 0 ? contexts[contexts.length - 1].workflow : null;
  }

  private emitEngineEvent(event: EngineEvent): void {
    for (const listener of this.engineListeners) {
      try {
        listener(event);
      } catch (err) {
        console.error("[WorkflowOrchestrator] Listener error:", err);
      }
    }
  }

  /**
   * Enforces strict state machine transitions for tasks.
   */
  private transitionTaskStatus(
    context: ExecutionContext,
    task: Task,
    newStatus: TaskStatus,
    reason?: string
  ): void {
    const prevStatus = task.status;
    if (prevStatus === newStatus) return;

    const allowed = LEGAL_TASK_TRANSITIONS[prevStatus];
    if (!allowed.includes(newStatus)) {
      throw new EngineError(
        `Illegal task state transition for '${task.id}' from '${prevStatus}' to '${newStatus}'.`,
        "ILLEGAL_STATE_TRANSITION",
        "Preserve existing verified state and prevent invalid transition."
      );
    }

    task.status = newStatus;
    const now = Date.now();

    if (newStatus === "Running" && !task.timestamps.startedAt) {
      task.timestamps.startedAt = now;
    } else if (newStatus === "Completed") {
      task.timestamps.completedAt = now;
    } else if (newStatus === "Failed") {
      task.timestamps.failedAt = now;
    }

    // Emit event on Layer 1 EventBus
    this.eventBus.publish(AppEventType.TASK_STATUS_CHANGED, {
      taskId: task.id,
      previousStatus: prevStatus,
      newStatus,
      workflowId: context.workflow.id,
    });

    // Map to Engine event
    let engineType: EngineEventType = "TASK_STARTED";
    if (newStatus === "Completed") engineType = "TASK_COMPLETED";
    else if (newStatus === "Failed") engineType = "TASK_FAILED";
    else if (newStatus === "AwaitingApproval") engineType = "TASK_AWAITING_APPROVAL";
    else if (newStatus === "Cancelled") engineType = "TASK_CANCELLED";

    this.emitEngineEvent({
      type: engineType,
      workflowId: context.workflow.id,
      taskId: task.id,
      actionType: task.actionType,
      status: newStatus,
      timestamp: now,
      error: task.error,
    });
  }

  /**
   * Persist current workflow state via repository.
   */
  private async persistWorkflow(context: ExecutionContext): Promise<void> {
    context.workflow.updatedAt = Date.now();
    await this.repository.workflows.save(context.workflow);
    this.eventBus.publish(AppEventType.WORKFLOW_UPDATED, {
      workflowId: context.workflow.id,
      status: context.workflow.status,
      activeTaskId: context.workflow.currentTaskId,
    });
  }

  /**
   * Initialize a new workflow from a validated Plan and begin execution.
   */
  public async startPlan(plan: Plan): Promise<Workflow> {
    const now = Date.now();
    const workflow: Workflow = {
      id: `wf_${now}_${Math.random().toString(36).substring(2, 7)}`,
      planId: plan.id,
      userGoal: plan.userGoal,
      tasks: plan.tasks.map((t) => ({
        ...t,
        status: "Pending",
        timestamps: { createdAt: now },
      })),
      status: "InProgress",
      createdAt: now,
      updatedAt: now,
    };

    const context: ExecutionContext = {
      workflow,
      activeListeners: new Map(),
      isPaused: false,
      isCancelled: false,
    };

    this.activeContexts.set(workflow.id, context);
    await this.persistWorkflow(context);

    this.emitEngineEvent({
      type: "WORKFLOW_STARTED",
      workflowId: workflow.id,
      status: "InProgress",
      timestamp: now,
    });

    // Run dependency graph asynchronously
    this.stepWorkflow(context).catch((err) => {
      console.error(`[WorkflowOrchestrator] Error running workflow ${workflow.id}:`, err);
    });

    return workflow;
  }

  /**
   * Step the dependency engine: finds tasks whose dependencies are completed and executes them.
   */
  public async stepWorkflow(context: ExecutionContext): Promise<void> {
    if (context.isCancelled || context.isPaused) {
      return;
    }

    const { workflow } = context;
    const taskMap = new Map<string, Task>(workflow.tasks.map((t) => [t.id, t]));

    // Check if any pending tasks can be cancelled because a dependency failed or cancelled
    for (const task of workflow.tasks) {
      if (task.status === "Pending") {
        const hasFailedDep = task.dependsOn.some((depId) => {
          const dep = taskMap.get(depId);
          return dep && (dep.status === "Failed" || dep.status === "Cancelled");
        });

        if (hasFailedDep) {
          this.transitionTaskStatus(context, task, "Cancelled");
        }
      }
    }

    // Find all tasks eligible to run:
    // status is Pending AND every dependency in dependsOn is Completed
    const eligibleTasks = workflow.tasks.filter((task) => {
      if (task.status !== "Pending") return false;
      return task.dependsOn.every((depId) => {
        const dep = taskMap.get(depId);
        return dep && dep.status === "Completed";
      });
    });

    if (eligibleTasks.length === 0) {
      this.evaluateWorkflowCompletion(context);
      return;
    }

    for (const task of eligibleTasks) {
      if (context.isCancelled || context.isPaused) break;
      workflow.currentTaskId = task.id;
      await this.executeTask(context, task);
    }

    await this.persistWorkflow(context);
  }

  /**
   * Execute an individual task according to its action type and requirements.
   */
  private async executeTask(context: ExecutionContext, task: Task): Promise<void> {
    // 1. Idempotency Check
    if (
      this.executedIdempotencyKeys.has(task.idempotencyKey) &&
      task.status === "Completed"
    ) {
      // Never re-execute a task that has already completed successfully
      return;
    }

    // 2. Event-Gated Task: WAIT_FOR_CALL_ENDED
    // Must subscribe to real CALL_ENDED event on eventBus, strictly NO setTimeout!
    if (task.actionType === ActionType.WAIT_FOR_CALL_ENDED) {
      this.transitionTaskStatus(context, task, "Running");
      await this.persistWorkflow(context);

      const unsubscribe = this.eventBus.subscribe(
        AppEventType.CALL_ENDED,
        async (evt) => {
          // Clean up listener
          unsubscribe();
          context.activeListeners.delete(task.id);

          task.result = { ...evt.payload };
          this.executedIdempotencyKeys.add(task.idempotencyKey);
          this.transitionTaskStatus(context, task, "Completed");
          await this.persistWorkflow(context);

          // Step next tasks
          this.stepWorkflow(context).catch((err) => {
            console.error("[WorkflowOrchestrator] stepWorkflow error:", err);
          });
        }
      );

      context.activeListeners.set(task.id, unsubscribe);
      return;
    }

    // 3. Approval Tasks: REQUEST_APPROVAL & REQUEST_EMAIL_APPROVAL
    // Stays in AwaitingApproval until APPROVAL_GRANTED or APPROVAL_DENIED event arrives.
    if (
      task.actionType === ActionType.REQUEST_APPROVAL ||
      task.actionType === ActionType.REQUEST_EMAIL_APPROVAL
    ) {
      this.transitionTaskStatus(context, task, "AwaitingApproval");
      context.workflow.status = "AwaitingApproval";
      await this.persistWorkflow(context);

      // Publish approval request on Layer 1 EventBus
      this.eventBus.publish(AppEventType.APPROVAL_REQUESTED, {
        taskId: task.id,
        actionType: task.actionType,
        summary: (task.params.summary as string) || `Approval required for ${task.actionType}`,
        timestamp: Date.now(),
      });

      const unsubGranted = this.eventBus.subscribe(
        AppEventType.APPROVAL_GRANTED,
        async (evt) => {
          if (evt.payload.taskId === task.id) {
            unsubGranted();
            unsubDenied();
            context.activeListeners.delete(task.id);

            this.executedIdempotencyKeys.add(task.idempotencyKey);
            this.transitionTaskStatus(context, task, "Completed");
            context.workflow.status = "InProgress";
            await this.persistWorkflow(context);

            this.stepWorkflow(context).catch((err) => {
              console.error("[WorkflowOrchestrator] stepWorkflow error:", err);
            });
          }
        }
      );

      const unsubDenied = this.eventBus.subscribe(
        AppEventType.APPROVAL_DENIED,
        async (evt) => {
          if (evt.payload.taskId === task.id) {
            unsubGranted();
            unsubDenied();
            context.activeListeners.delete(task.id);

            this.transitionTaskStatus(context, task, "Cancelled");
            await this.persistWorkflow(context);

            this.stepWorkflow(context).catch((err) => {
              console.error("[WorkflowOrchestrator] stepWorkflow error:", err);
            });
          }
        }
      );

      context.activeListeners.set(task.id, () => {
        unsubGranted();
        unsubDenied();
      });
      return;
    }

    // 4. Verification Task: VERIFY_COMPLETION
    if (task.actionType === ActionType.VERIFY_COMPLETION) {
      this.transitionTaskStatus(context, task, "Running");
      task.result = { verified: true, timestamp: Date.now() };
      this.executedIdempotencyKeys.add(task.idempotencyKey);
      this.transitionTaskStatus(context, task, "Completed");
      await this.persistWorkflow(context);
      this.evaluateWorkflowCompletion(context);
      return;
    }

    // 5. Standard Dispatcher Task (CALL_CONTACT, PREPARE_WHATSAPP, SEND_WHATSAPP, PHOTO, EMAIL, etc.)
    this.transitionTaskStatus(context, task, "Running");
    await this.persistWorkflow(context);

    try {
      const dispatchRes = await this.dispatcher.executeTask(
        task,
        (attempt, err) => {
          this.emitEngineEvent({
            type: "TASK_FAILED",
            workflowId: context.workflow.id,
            taskId: task.id,
            actionType: task.actionType,
            status: "Running",
            timestamp: Date.now(),
            error: `Retry ${attempt}: ${err}`,
          });
        }
      );

      if (dispatchRes.success) {
        task.result = (dispatchRes.data as Record<string, unknown>) ?? { success: true };
        this.executedIdempotencyKeys.add(task.idempotencyKey);
        this.transitionTaskStatus(context, task, "Completed");
        await this.persistWorkflow(context);
        await this.stepWorkflow(context);
      } else {
        task.error = dispatchRes.error || "Execution failed";
        this.transitionTaskStatus(context, task, "Failed");
        context.workflow.status = "Failed";
        await this.persistWorkflow(context);
        this.emitEngineEvent({
          type: "WORKFLOW_FAILED",
          workflowId: context.workflow.id,
          status: "Failed",
          timestamp: Date.now(),
          error: task.error,
        });
      }
    } catch (err: unknown) {
      task.error = err instanceof Error ? err.message : String(err);
      this.transitionTaskStatus(context, task, "Failed");
      context.workflow.status = "Failed";
      await this.persistWorkflow(context);
      this.emitEngineEvent({
        type: "WORKFLOW_FAILED",
        workflowId: context.workflow.id,
        status: "Failed",
        timestamp: Date.now(),
        error: task.error,
      });
    }
  }

  /**
   * Check if all tasks have finished to mark workflow completion.
   */
  private evaluateWorkflowCompletion(context: ExecutionContext): void {
    const { workflow } = context;
    const allTerminal = workflow.tasks.every(
      (t) => t.status === "Completed" || t.status === "Cancelled" || t.status === "Failed"
    );

    if (allTerminal && workflow.status !== "Completed" && workflow.status !== "Failed" && workflow.status !== "Cancelled") {
      const anyFailed = workflow.tasks.some((t) => t.status === "Failed");
      const anyCompleted = workflow.tasks.some((t) => t.status === "Completed");

      if (anyFailed) {
        workflow.status = "Failed";
        this.emitEngineEvent({
          type: "WORKFLOW_FAILED",
          workflowId: workflow.id,
          status: "Failed",
          timestamp: Date.now(),
        });
      } else if (anyCompleted) {
        workflow.status = "Completed";
        this.emitEngineEvent({
          type: "WORKFLOW_COMPLETED",
          workflowId: workflow.id,
          status: "Completed",
          timestamp: Date.now(),
        });
      }
      this.persistWorkflow(context).catch((err) => {
        console.error("[WorkflowOrchestrator] persistWorkflow error:", err);
      });
    }
  }

  /**
   * Pause execution of an in-progress workflow.
   * If workflowId is omitted, pauses the currently active workflow.
   */
  public async pauseWorkflow(workflowId?: string): Promise<Workflow> {
    const id = workflowId ?? this.getActiveWorkflow()?.id;
    if (!id) {
      throw new EngineError(
        "No active workflow found to pause.",
        "WORKFLOW_NOT_FOUND",
        "Load workflow from persistent repository before attempting pause."
      );
    }
    const context = this.activeContexts.get(id);
    if (!context) {
      throw new EngineError(
        `Workflow '${workflowId}' not found in active contexts.`,
        "WORKFLOW_NOT_FOUND",
        "Load workflow from persistent repository before attempting pause."
      );
    }

    context.isPaused = true;
    (context.workflow.status as ExtendedWorkflowStatus) = "Paused";
    await this.persistWorkflow(context);

    this.emitEngineEvent({
      type: "WORKFLOW_PAUSED",
      workflowId: id,
      status: "Paused",
      timestamp: Date.now(),
    });

    return context.workflow;
  }

  /**
   * Resume a paused workflow or restore after page refresh.
   * If workflowId is omitted, resumes the currently active workflow.
   */
  public async resumeWorkflow(workflowId?: string): Promise<Workflow> {
    const id = workflowId ?? this.getActiveWorkflow()?.id;
    if (!id) {
      throw new EngineError(
        "No active workflow found to resume.",
        "WORKFLOW_NOT_FOUND",
        "Specify a valid workflow ID."
      );
    }
    let context = this.activeContexts.get(id);

    // If not in memory, restore from persistent storage
    if (!context) {
      const savedWorkflow = await this.repository.workflows.getById(id);
      if (!savedWorkflow) {
        throw new EngineError(
          `Workflow '${id}' not found in repository.`,
          "WORKFLOW_NOT_FOUND",
          "Ensure workflow ID exists in localStorage repository."
        );
      }

      context = {
        workflow: savedWorkflow,
        activeListeners: new Map(),
        isPaused: false,
        isCancelled: false,
      };
      this.activeContexts.set(id, context);

      // Register already completed idempotency keys
      for (const task of savedWorkflow.tasks) {
        if (task.status === "Completed") {
          this.executedIdempotencyKeys.add(task.idempotencyKey);
        }
      }
    }

    context.isPaused = false;
    context.isCancelled = false;
    context.workflow.status = "InProgress";
    await this.persistWorkflow(context);

    this.emitEngineEvent({
      type: "WORKFLOW_RESUMED",
      workflowId: id,
      status: "InProgress",
      timestamp: Date.now(),
    });

    // Re-bind listeners for any gated tasks that were awaiting events
    for (const task of context.workflow.tasks) {
      if (
        task.actionType === ActionType.WAIT_FOR_CALL_ENDED &&
        task.status === "Running"
      ) {
        this.executeTask(context, task).catch((err) => {
          console.error("[WorkflowOrchestrator] rebind call error:", err);
        });
      } else if (
        (task.actionType === ActionType.REQUEST_APPROVAL ||
          task.actionType === ActionType.REQUEST_EMAIL_APPROVAL) &&
        task.status === "AwaitingApproval"
      ) {
        this.executeTask(context, task).catch((err) => {
          console.error("[WorkflowOrchestrator] rebind approval error:", err);
        });
      }
    }

    // Continue dependency execution
    this.stepWorkflow(context).catch((err) => {
      console.error("[WorkflowOrchestrator] stepWorkflow error on resume:", err);
    });

    return context.workflow;
  }

  /**
   * Cancel an in-progress or pending workflow immediately.
   * Stops future tasks and cleans up all active event listeners.
   * If workflowId is omitted, cancels the currently active workflow.
   */
  public async cancelWorkflow(workflowId?: string): Promise<Workflow> {
    const id = workflowId ?? this.getActiveWorkflow()?.id;
    if (!id) {
      throw new EngineError(
        "No active workflow found to cancel.",
        "WORKFLOW_NOT_FOUND",
        "Specify a valid workflow ID."
      );
    }
    const context = this.activeContexts.get(id);
    if (!context) {
      const saved = await this.repository.workflows.getById(id);
      if (saved) {
        saved.status = "Cancelled";
        await this.repository.workflows.save(saved);
        return saved;
      }
      throw new EngineError(
        `Workflow '${id}' not found.`,
        "WORKFLOW_NOT_FOUND",
        "Check workflow ID in repository."
      );
    }

    context.isCancelled = true;

    // Unsubscribe all active event bus listeners immediately
    for (const [taskId, unsub] of context.activeListeners.entries()) {
      try {
        unsub();
      } catch (err) {
        console.error(`[WorkflowOrchestrator] Error unsubscribing task ${taskId}:`, err);
      }
    }
    context.activeListeners.clear();

    // Mark all non-terminal tasks as Cancelled
    for (const task of context.workflow.tasks) {
      if (
        task.status === "Pending" ||
        task.status === "Running" ||
        task.status === "AwaitingApproval"
      ) {
        task.status = "Cancelled";
      }
    }

    context.workflow.status = "Cancelled";
    await this.persistWorkflow(context);

    this.emitEngineEvent({
      type: "WORKFLOW_CANCELLED",
      workflowId: id,
      status: "Cancelled",
      timestamp: Date.now(),
    });

    return context.workflow;
  }

  public async getWorkflow(workflowId: string): Promise<Workflow | null> {
    const active = this.activeContexts.get(workflowId);
    if (active) return active.workflow;
    return this.repository.workflows.getById(workflowId);
  }
}

export const globalOrchestrator = new WorkflowOrchestrator();
