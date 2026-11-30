import { describe, it, expect, beforeEach } from "vitest";
import {
  ALL_DEMO_SCENARIOS,
  scenarioA,
  scenarioB,
  scenarioC,
  scenarioD,
  scenarioE,
} from "../src/scenarios";
import { globalEventBus } from "../src/core/eventBus";
import { failureInjection } from "../src/adapters/failureInjection";

describe("Layer 9 Runnable Scenarios Contracts", () => {
  it("exports exactly five runnable demo scenarios (A, B, C, D, E)", () => {
    expect(ALL_DEMO_SCENARIOS).toHaveLength(5);
    const keys = ALL_DEMO_SCENARIOS.map((s) => s.key);
    expect(keys).toEqual(["A", "B", "C", "D", "E"]);
  });

  it("each scenario provides complete senior explanation and expected outcome", () => {
    for (const sc of ALL_DEMO_SCENARIOS) {
      expect(sc.title).toBeTruthy();
      expect(sc.seniorExplanation).toBeTruthy();
      expect(sc.expectedOutcome).toBeTruthy();
      expect(typeof sc.run).toBe("function");
    }
  });
});

describe("Layer 9 Scenario Execution & Recovery Verifications", () => {
  beforeEach(() => {
    globalEventBus.clearEventLog();
    failureInjection.reset();
  });

  it("Scenario B executes duplicate contact disambiguation and returns selected contact", async () => {
    const logs: string[] = [];
    const res = await scenarioB.run((log) => {
      logs.push(log.stage + ": " + log.description);
    });

    expect(res.success).toBe(true);
    expect(res.summary).toContain("Ravi Sharma (Son (Beta))");
    expect(logs.some((l) => l.includes("Disambiguation Detected") || l.includes("Senior Safety Gate"))).toBe(true);
  });

  it("Scenario C executes low confidence clarification and pending-only correction", async () => {
    const logs: string[] = [];
    const res = await scenarioC.run((log) => {
      logs.push(log.description);
    });

    expect(res.success).toBe(true);
    expect(res.summary).toContain("In-flight correction modified Pending tasks only");
    expect(logs.some((l) => l.includes("Completed call was PRESERVED"))).toBe(true);
  });

  it("Scenario D executes network failure injection and safe retry recovery", async () => {
    const logs: string[] = [];
    const res = await scenarioD.run((log) => {
      logs.push(log.description);
    });

    expect(res.success).toBe(true);
    expect(res.summary).toContain("without duplicate send");
    expect(failureInjection.isNetworkFailureActive()).toBe(false);
  });

  it("Scenario E executes mid-workflow cancellation and verifies all downstream tasks cancelled", async () => {
    const logs: string[] = [];
    const res = await scenarioE.run((log) => {
      logs.push(log.description);
    });

    expect(res.success).toBe(true);
    expect(res.workflow?.status).toBe("Cancelled");
    expect(logs.some((l) => l.includes("status is 'Cancelled'"))).toBe(true);
  });

  it("Scenario A executes full 10-step flow end-to-end", async () => {
    const logs: string[] = [];
    const res = await scenarioA.run((log) => {
      logs.push(log.description);
    });

    expect(res.success).toBe(true);
    expect(res.workflow?.status).toBe("Completed");
    expect(logs.length).toBeGreaterThan(5);
  });
});
