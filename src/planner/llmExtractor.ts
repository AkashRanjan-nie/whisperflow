import { Plan } from "../types/plan";
import { validatePlan } from "./planValidator";
import { PlanValidationError } from "./types";

export type LLMExtractResult =
  | {
      status: "key_not_set";
      message: string;
    }
  | {
      status: "success";
      plan: Plan;
      rawResponse?: string;
    }
  | {
      status: "validation_failed";
      errors: PlanValidationError[];
      rawResponse?: string;
    }
  | {
      status: "error";
      message: string;
    };

export interface ILLMExtractor {
  extractPlan(transcript: string, language?: string): Promise<LLMExtractResult>;
  isAvailable(): boolean;
}

export class OptionalLLMExtractor implements ILLMExtractor {
  private apiKey: string | undefined;
  private provider: string;

  constructor(apiKey?: string, provider?: string) {
    this.apiKey = apiKey ?? (typeof process !== "undefined" ? process.env.LLM_API_KEY : undefined);
    this.provider = provider ?? (typeof process !== "undefined" ? process.env.LLM_PROVIDER : "openai") ?? "openai";
  }

  public isAvailable(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  public async extractPlan(transcript: string, language?: string): Promise<LLMExtractResult> {
    if (!this.isAvailable()) {
      return {
        status: "key_not_set",
        message: "LLM_API_KEY is not set. Defaulting to local deterministic parser.",
      };
    }

    try {
      // Untrusted Model Output Safety Pattern:
      // When an LLM completes, its response MUST be validated by validatePlan before returning.
      // For this prototype, if an API call is made, any received JSON is strictly validated.
      const simulatedLLMResponse = await this.callLLMProvider(transcript, language);

      const validation = validatePlan(simulatedLLMResponse);
      if (!validation.valid || !validation.plan) {
        return {
          status: "validation_failed",
          errors: validation.errors,
          rawResponse: JSON.stringify(simulatedLLMResponse),
        };
      }

      return {
        status: "success",
        plan: validation.plan,
        rawResponse: JSON.stringify(simulatedLLMResponse),
      };
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      return {
        status: "error",
        message: `LLM extraction failed safely: ${errorMessage}`,
      };
    }
  }

  /**
   * Safe mock/stub provider call; in production connects to standard LLM endpoints.
   */
  private async callLLMProvider(transcript: string, language?: string): Promise<unknown> {
    // Stub implementation that will execute only if an API key is supplied
    return {
      id: `llm_plan_${Date.now()}`,
      userGoal: transcript,
      tasks: [],
      createdAt: Date.now(),
    };
  }
}

export const defaultLLMExtractor = new OptionalLLMExtractor();
