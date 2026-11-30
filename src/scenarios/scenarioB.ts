import { ScenarioDefinition, ScenarioStepLog } from "./types";
import { SEED_CONTACTS } from "../data/seedContacts";
import { ContactsAdapter } from "../adapters/contactsAdapter";
import { parseIntent } from "../planner/intentParser";
import { buildPlan } from "../planner/planBuilder";

/**
 * Scenario B: Duplicate contact and clarification.
 * Senior asks to "Call Ravi". System identifies multiple matching contacts (Son vs Accountant)
 * and asks for disambiguation instead of guessing or calling the wrong person.
 */
export const scenarioB: ScenarioDefinition = {
  id: "scenario_b_duplicate_contact",
  key: "B",
  title: "B. Duplicate Contact Disambiguation & Clarification",
  subtitle: "Safety against accidental calls to wrong person",
  seniorExplanation:
    "When you say 'Call Ravi', SARA finds two contacts named Ravi Sharma (your Son in Delhi and your Accountant in Mumbai). SARA stops and asks which Ravi you meant.",
  expectedOutcome:
    "Duplicate matches detected, contact disambiguation modal triggered, user selects 'Son', plan updates safely.",
  run: async (onProgress) => {
    const logs: ScenarioStepLog[] = [];
    const log = (
      stage: string,
      description: string,
      status: ScenarioStepLog["status"],
      metadata?: Record<string, unknown>
    ) => {
      const entry: ScenarioStepLog = { timestamp: Date.now(), stage, description, status, metadata };
      logs.push(entry);
      onProgress(entry);
    };

    log("User Input", "Senior says: 'Call Ravi and tell him I reached home'", "running");

    log("Contact Lookup", "Searching contacts directory for 'Ravi'...", "running");
    const contactsAdapter = new ContactsAdapter();
    const query = "Ravi";
    const matches = SEED_CONTACTS.filter((c) =>
      c.name.toLowerCase().includes(query.toLowerCase())
    );

    log(
      "Disambiguation Detected",
      `Found ${matches.length} matching contacts with identical name 'Ravi Sharma'`,
      "running",
      { matches: matches.map((m) => `${m.name} (${m.relationship}) - ${m.city}`) }
    );

    if (matches.length > 1) {
      log(
        "Senior Safety Gate",
        "SARA prevents auto-dialing. Presenting Disambiguation Clarification Modal to senior.",
        "completed",
        {
          option1: `${matches[0].name} (${matches[0].relationship}) - ${matches[0].city}`,
          option2: `${matches[1].name} (${matches[1].relationship}) - ${matches[1].city}`,
        }
      );

      // Simulate senior choosing Son (Beta)
      const selected = matches.find((c) => c.relationship.includes("Son")) || matches[0];
      log(
        "Contact Disambiguated",
        `Senior selected: ${selected.name} (${selected.relationship}) in ${selected.city}`,
        "completed"
      );

      // Build plan with the verified disambiguated contact
      const parseRes = await parseIntent("Call Ravi Sharma", "en");
      if (parseRes.status !== "success") {
        return { success: false, summary: "Parse failed", logs };
      }
      const plan = buildPlan(parseRes.intent);
      plan.tasks[0].params = {
        contactName: `${selected.name} (${selected.relationship})`,
        phoneNumber: selected.phoneNumber,
      };

      log(
        "Plan Parameterized",
        `Task CALL_CONTACT safely targeted to ${selected.name} (${selected.phoneNumber})`,
        "completed"
      );

      return {
        success: true,
        summary: `Successfully disambiguated duplicate contact: selected ${selected.name} (${selected.relationship}).`,
        logs,
      };
    }

    return {
      success: false,
      summary: "Expected multiple contact matches for Ravi.",
      logs,
    };
  },
};
