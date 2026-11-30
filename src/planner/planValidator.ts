import { z } from "zod";
import { ActionType } from "../types/action";
import { Plan } from "../types/plan";
import { Task } from "../types/task";
import { PlanValidationError, PlanValidationResult } from "./types";

// Schema for ActionType
const ActionTypeSchema = z.nativeEnum(ActionType);

// Schema for TaskStatus
const TaskStatusSchema = z.enum([
  "Pending",
  "Running",
  "AwaitingApproval",
  "Completed",
  "Failed",
  "Cancelled",
]);

// Schema for Task
const TaskSchema = z.object({
  id: z.string().min(1, "Task id cannot be empty"),
  actionType: ActionTypeSchema,
  params: z.record(z.string(), z.unknown()),
  dependsOn: z.array(z.string()),
  status: TaskStatusSchema,
  requiredPermissions: z.array(z.string()),
  requiresApproval: z.boolean(),
  idempotencyKey: z.string().min(1, "idempotencyKey is required"),
  timestamps: z.object({
    createdAt: z.number(),
    startedAt: z.number().optional(),
    completedAt: z.number().optional(),
    failedAt: z.number().optional(),
  }),
});

// Schema for Plan
const PlanSchema = z.object({
  id: z.string().min(1, "Plan id cannot be empty"),
  userGoal: z.string().min(1, "userGoal cannot be empty"),
  tasks: z.array(TaskSchema).min(1, "Plan must contain at least one task"),
  createdAt: z.number(),
  confidenceScore: z.number().optional(),
});

/**
 * Checks for dependency cycles using Depth First Search (DFS).
 */
function checkDependencyCycles(tasks: Task[]): { hasCycle: boolean; cycleTaskIds?: string[] } {
  const taskMap = new Map<string, Task>(tasks.map((t) => [t.id, t]));
  const visited = new Set<string>();
  const recursionStack = new Set<string>();

  function dfs(taskId: string, path: string[]): boolean {
    visited.add(taskId);
    recursionStack.add(taskId);

    const task = taskMap.get(taskId);
    if (task) {
      for (const depId of task.dependsOn) {
        if (!visited.has(depId)) {
          if (dfs(depId, [...path, depId])) {
            return true;
          }
        } else if (recursionStack.has(depId)) {
          return true;
        }
      }
    }

    recursionStack.delete(taskId);
    return false;
  }

  for (const task of tasks) {
    if (!visited.has(task.id)) {
      if (dfs(task.id, [task.id])) {
        return { hasCycle: true };
      }
    }
  }

  return { hasCycle: false };
}

/**
 * Finds all upstream predecessor task IDs transitively reachable from a task.
 */
function getTransitivePredecessors(taskId: string, taskMap: Map<string, Task>): Set<string> {
  const predecessors = new Set<string>();
  const queue = [...(taskMap.get(taskId)?.dependsOn ?? [])];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    if (!predecessors.has(currentId)) {
      predecessors.add(currentId);
      const currentTask = taskMap.get(currentId);
      if (currentTask) {
        queue.push(...currentTask.dependsOn);
      }
    }
  }

  return predecessors;
}

/**
 * Validate a plan against schema, dependency consistency, cycles, and safety approval rules.
 */
export function validatePlan(plan: unknown): PlanValidationResult {
  const errors: PlanValidationError[] = [];

  // 1. Zod Schema Validation
  const parseResult = PlanSchema.safeParse(plan);
  if (!parseResult.success) {
    for (const issue of parseResult.error.issues) {
      const isActionTypeError = issue.path.includes("actionType");
      errors.push({
        code: isActionTypeError ? "UNKNOWN_ACTION_TYPE" : "INVALID_SCHEMA",
        message: `${issue.path.join(".")}: ${issue.message}`,
      });
    }
    return { valid: false, errors };
  }

  const typedPlan = parseResult.data as Plan;
  const taskMap = new Map<string, Task>(typedPlan.tasks.map((t) => [t.id, t]));

  // 2. Missing Dependencies Check
  for (const task of typedPlan.tasks) {
    for (const depId of task.dependsOn) {
      if (!taskMap.has(depId)) {
        errors.push({
          code: "MISSING_DEPENDENCY",
          message: `Task ${task.id} (${task.actionType}) depends on missing task ID '${depId}'`,
          taskId: task.id,
        });
      }
    }
  }

  // 3. Dependency Cycle Check
  const cycleResult = checkDependencyCycles(typedPlan.tasks);
  if (cycleResult.hasCycle) {
    errors.push({
      code: "DEPENDENCY_CYCLE",
      message: "Circular dependency detected among tasks in plan",
    });
  }

  // 4. Upstream Approval Invariants
  for (const task of typedPlan.tasks) {
    if (task.actionType === ActionType.SEND_WHATSAPP_MESSAGE) {
      if (!task.requiresApproval) {
        errors.push({
          code: "MISSING_UPSTREAM_APPROVAL",
          message: `Task ${task.id} (${task.actionType}) must have requiresApproval set to true`,
          taskId: task.id,
        });
      }

      const predecessors = getTransitivePredecessors(task.id, taskMap);
      const hasReqApproval = Array.from(predecessors).some(
        (id) => taskMap.get(id)?.actionType === ActionType.REQUEST_APPROVAL
      );

      if (!hasReqApproval) {
        errors.push({
          code: "MISSING_UPSTREAM_APPROVAL",
          message: `Task ${task.id} (SEND_WHATSAPP_MESSAGE) must depend on an upstream REQUEST_APPROVAL task`,
          taskId: task.id,
        });
      }
    }

    if (task.actionType === ActionType.SEND_EMAIL) {
      if (!task.requiresApproval) {
        errors.push({
          code: "MISSING_UPSTREAM_APPROVAL",
          message: `Task ${task.id} (${task.actionType}) must have requiresApproval set to true`,
          taskId: task.id,
        });
      }

      const predecessors = getTransitivePredecessors(task.id, taskMap);
      const hasReqEmailApproval = Array.from(predecessors).some(
        (id) => taskMap.get(id)?.actionType === ActionType.REQUEST_EMAIL_APPROVAL
      );

      if (!hasReqEmailApproval) {
        errors.push({
          code: "MISSING_UPSTREAM_APPROVAL",
          message: `Task ${task.id} (SEND_EMAIL) must depend on an upstream REQUEST_EMAIL_APPROVAL task`,
          taskId: task.id,
        });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    plan: errors.length === 0 ? typedPlan : undefined,
  };
}
