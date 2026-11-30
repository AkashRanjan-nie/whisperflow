import { Workflow } from "../types/plan";

export type ScenarioId =
  | "scenario_a_full_flow"
  | "scenario_b_duplicate_contact"
  | "scenario_c_misheard_correction"
  | "scenario_d_network_retry"
  | "scenario_e_user_cancellation";

export interface ScenarioStepLog {
  timestamp: number;
  stage: string;
  description: string;
  status: "pending" | "running" | "completed" | "recovered" | "failed" | "cancelled";
  metadata?: Record<string, unknown>;
}

export interface ScenarioDefinition {
  id: ScenarioId;
  key: "A" | "B" | "C" | "D" | "E";
  title: string;
  subtitle: string;
  seniorExplanation: string;
  expectedOutcome: string;
  run: (onProgress: (log: ScenarioStepLog) => void) => Promise<{
    success: boolean;
    workflow?: Workflow;
    summary: string;
    logs: ScenarioStepLog[];
  }>;
}
