import { Task } from "./task";

export interface Plan {
  id: string;
  userGoal: string;
  tasks: Task[];
  createdAt: number;
  confidenceScore?: number;
}

export type WorkflowStatus =
  | "Pending"
  | "InProgress"
  | "AwaitingApproval"
  | "Completed"
  | "Failed"
  | "Cancelled";

export interface Workflow {
  id: string;
  planId: string;
  userGoal: string;
  tasks: Task[];
  status: WorkflowStatus;
  currentTaskId?: string;
  createdAt: number;
  updatedAt: number;
  metadata?: Record<string, unknown>;
}
