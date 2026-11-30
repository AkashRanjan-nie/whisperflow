import { ActionType } from "./action";

export type TaskStatus =
  | "Pending"
  | "Running"
  | "AwaitingApproval"
  | "Completed"
  | "Failed"
  | "Cancelled";

export interface RetryPolicy {
  maxRetries: number;
  currentRetryCount: number;
  backoffMs: number;
}

export interface TaskTimestamps {
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  failedAt?: number;
}

export interface Task<TParams = Record<string, unknown>, TResult = Record<string, unknown>> {
  id: string;
  actionType: ActionType;
  params: TParams;
  dependsOn: string[];
  status: TaskStatus;
  requiredPermissions: string[];
  requiresApproval: boolean;
  retryPolicy?: RetryPolicy;
  result?: TResult;
  error?: string;
  idempotencyKey: string;
  timestamps: TaskTimestamps;
}
