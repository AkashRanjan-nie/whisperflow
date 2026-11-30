import { scenarioA } from "./scenarioA";
import { scenarioB } from "./scenarioB";
import { scenarioC } from "./scenarioC";
import { scenarioD } from "./scenarioD";
import { scenarioE } from "./scenarioE";
import { ScenarioDefinition } from "./types";
import { initializeDefaultAdapters } from "../adapters";
import { globalAdapterRegistry } from "../engine/registry";

// Ensure globalAdapterRegistry has all 5 adapters registered
if (globalAdapterRegistry.getAllAdapters().length === 0) {
  initializeDefaultAdapters(globalAdapterRegistry);
}

export * from "./types";
export * from "./scenarioA";
export * from "./scenarioB";
export * from "./scenarioC";
export * from "./scenarioD";
export * from "./scenarioE";

export const ALL_DEMO_SCENARIOS: ScenarioDefinition[] = [
  scenarioA,
  scenarioB,
  scenarioC,
  scenarioD,
  scenarioE,
];
