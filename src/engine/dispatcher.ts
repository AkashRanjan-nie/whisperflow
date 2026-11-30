import { AdapterResult } from "../types/adapter";
import { Task } from "../types/task";
import { AdapterNotFoundError, UnverifiedResultError } from "./errors";
import { AdapterRegistry } from "./registry";

export interface DispatcherResult {
  success: boolean;
  data?: unknown;
  error?: string;
  simulated?: boolean;
}

export class ActionDispatcher {
  private registry: AdapterRegistry;

  constructor(registry: AdapterRegistry) {
    this.registry = registry;
  }

  /**
   * Dispatches a task to its registered adapter.
   * Enforces retryPolicy on transient errors and strictly verifies the adapter result.
   */
  public async executeTask(
    task: Task,
    onRetry?: (attempt: number, error: string) => void
  ): Promise<DispatcherResult> {
    const adapter = this.registry.getAdapterForAction(task.actionType);
    if (!adapter) {
      throw new AdapterNotFoundError(task.actionType);
    }

    const retryPolicy = task.retryPolicy ?? {
      maxRetries: 0,
      currentRetryCount: 0,
      backoffMs: 500,
    };

    let attempt = 0;
    let lastError = "Execution failed";

    while (attempt <= retryPolicy.maxRetries) {
      try {
        const result: AdapterResult = await adapter.execute(task);

        // Strict verification: result must explicitly indicate success: true
        if (!result || typeof result !== "object" || result.success !== true) {
          throw new UnverifiedResultError(
            task.id,
            result?.error || "Adapter returned non-success or malformed response"
          );
        }

        return {
          success: true,
          data: result.data,
          simulated: result.simulated ?? false,
        };
      } catch (err: unknown) {
        lastError = err instanceof Error ? err.message : String(err);
        attempt++;

        if (attempt <= retryPolicy.maxRetries) {
          retryPolicy.currentRetryCount = attempt;
          if (onRetry) {
            onRetry(attempt, lastError);
          }
          if (retryPolicy.backoffMs > 0) {
            await new Promise((resolve) => setTimeout(resolve, retryPolicy.backoffMs));
          }
        } else {
          break;
        }
      }
    }

    return {
      success: false,
      error: lastError,
    };
  }
}
