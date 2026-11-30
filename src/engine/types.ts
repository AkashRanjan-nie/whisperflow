import { ActionType } from "../types/action";
import { Workflow, WorkflowStatus } from "../types/plan";
import { Task, TaskStatus } from "../types/task";

export type ExtendedWorkflowStatus = WorkflowStatus | "Paused";

export type EngineEventType =
  | "TASK_STARTED"
  | "TASK_COMPLETED"
  | "TASK_FAILED"
  | "TASK_AWAITING_APPROVAL"
  | "TASK_CANCELLED"
  | "WORKFLOW_STARTED"
  | "WORKFLOW_PAUSED"
  | "WORKFLOW_RESUMED"
  | "WORKFLOW_COMPLETED"
  | "WORKFLOW_FAILED"
  | "WORKFLOW_CANCELLED";

export interface EngineEvent {
  type: EngineEventType;
  workflowId: string;
  taskId?: string;
  actionType?: ActionType;
  status?: TaskStatus | ExtendedWorkflowStatus;
  timestamp: number;
  data?: Record<string, unknown>;
  error?: string;
}

export type EngineEventListener = (event: EngineEvent) => void;

export interface OrchestratorOptions {
  autoStart?: boolean;
}

export interface ExecutionContext {
  workflow: Workflow;
  activeListeners: Map<string, () => void>; // taskId -> unsubscribe fn
  isPaused: boolean;
  isCancelled: boolean;
}
