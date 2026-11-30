import { Task } from "./task";

export type AdapterMode = "REAL" | "SIMULATED" | "UNAVAILABLE";

export interface AdapterHealth {
  healthy: boolean;
  message?: string;
  checkedAt: number;
}

export interface AdapterResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  simulated: boolean;
}

export interface Adapter {
  readonly id: string;
  readonly mode: AdapterMode;
  readonly capabilities: string[];
  execute(task: Task): Promise<AdapterResult>;
  healthCheck(): Promise<AdapterHealth>;
}
