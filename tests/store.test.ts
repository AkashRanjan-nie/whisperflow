import { describe, it, expect, beforeEach } from "vitest";
import {
  createSaraRepository,
  safeJsonParse,
  STORAGE_KEYS,
  STORAGE_VERSION,
  DEFAULT_USER_SETTINGS,
} from "../src/core/store/localStorageRepository";
import { ISaraRepository } from "../src/core/store/types";
import { Workflow } from "../src/types/plan";
import { Contact } from "../src/types/common";
import { ActionType } from "../src/types/action";

// Simple mock storage for isolated testing
class MockStorage implements Storage {
  private map = new Map<string, string>();

  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

describe("Store / Repository (Layer 1)", () => {
  let mockStorage: MockStorage;
  let repo: ISaraRepository;

  beforeEach(() => {
    mockStorage = new MockStorage();
    repo = createSaraRepository(mockStorage);
  });

  describe("safeJsonParse", () => {
    it("safely handles valid JSON", () => {
      expect(safeJsonParse('{"a":1}', { a: 0 })).toEqual({ a: 1 });
    });

    it("returns fallback on null, undefined or empty string", () => {
      expect(safeJsonParse(null, "default")).toBe("default");
      expect(safeJsonParse(undefined as any, "default")).toBe("default");
      expect(safeJsonParse("   ", "default")).toBe("default");
    });

    it("returns fallback on malformed JSON without throwing", () => {
      expect(safeJsonParse("invalid-json{", { fallback: true })).toEqual({
        fallback: true,
      });
    });
  });

  describe("Versioned storage keys", () => {
    it("uses v1 versioned keys", () => {
      expect(STORAGE_VERSION).toBe("v1");
      expect(STORAGE_KEYS.WORKFLOWS).toBe("sara_v1_workflows");
      expect(STORAGE_KEYS.SETTINGS).toBe("sara_v1_settings");
      expect(STORAGE_KEYS.CONTACTS).toBe("sara_v1_contacts_overrides");
    });
  });

  describe("WorkflowRepository", () => {
    const mockWorkflow: Workflow = {
      id: "wf_1",
      planId: "plan_1",
      userGoal: "Call Beta Rahul",
      status: "Pending",
      tasks: [
        {
          id: "t_1",
          actionType: ActionType.CALL_CONTACT,
          params: { contactId: "c_rahul" },
          dependsOn: [],
          status: "Pending",
          requiredPermissions: ["PHONE_CALL"],
          requiresApproval: true,
          idempotencyKey: "idem_1",
          timestamps: { createdAt: 1000 },
        },
      ],
      createdAt: 1000,
      updatedAt: 1000,
    };

    it("saves and retrieves workflows", async () => {
      await repo.workflows.save(mockWorkflow);
      const retrieved = await repo.workflows.getById("wf_1");
      expect(retrieved).not.toBeNull();
      expect(retrieved?.userGoal).toBe("Call Beta Rahul");
    });

    it("updates existing workflow", async () => {
      await repo.workflows.save(mockWorkflow);
      await repo.workflows.save({
        ...mockWorkflow,
        status: "Completed",
      });

      const updated = await repo.workflows.getById("wf_1");
      expect(updated?.status).toBe("Completed");
    });

    it("deletes workflow by ID", async () => {
      await repo.workflows.save(mockWorkflow);
      await repo.workflows.delete("wf_1");

      const all = await repo.workflows.getAll();
      expect(all).toHaveLength(0);
    });
  });

  describe("SettingsRepository", () => {
    it("returns senior-friendly default settings when empty", async () => {
      const settings = await repo.settings.getSettings();
      expect(settings.language).toBe("en-IN");
      expect(settings.largeText).toBe(true);
      expect(settings.requireApprovalForActions).toBe(true);
      expect(settings.voiceSpeed).toBe(0.9);
    });

    it("updates settings partially and persists them", async () => {
      const updated = await repo.settings.updateSettings({
        language: "hi-IN",
        highContrast: true,
      });

      expect(updated.language).toBe("hi-IN");
      expect(updated.highContrast).toBe(true);
      expect(updated.largeText).toBe(true); // preserved

      const fetched = await repo.settings.getSettings();
      expect(fetched.language).toBe("hi-IN");
      expect(fetched.highContrast).toBe(true);
    });

    it("resets settings to defaults", async () => {
      await repo.settings.updateSettings({ highContrast: true, voiceSpeed: 1.2 });
      const reset = await repo.settings.resetSettings();
      expect(reset).toEqual(DEFAULT_USER_SETTINGS);
    });
  });

  describe("ContactsRepository", () => {
    const mockContact: Contact = {
      id: "c_1",
      name: "Dr. Sharma",
      relationship: "Physician",
      phoneNumber: "+919811122233",
      isQuickDial: true,
    };

    it("saves and retrieves custom contact overrides", async () => {
      await repo.contacts.saveContactOverride(mockContact);
      const contacts = await repo.contacts.getContactsOverrides();
      expect(contacts).toHaveLength(1);
      expect(contacts[0].name).toBe("Dr. Sharma");
    });

    it("deletes contact override", async () => {
      await repo.contacts.saveContactOverride(mockContact);
      await repo.contacts.deleteContactOverride("c_1");
      const contacts = await repo.contacts.getContactsOverrides();
      expect(contacts).toHaveLength(0);
    });
  });

  describe("clearDemoData", () => {
    it("clears workflows and contacts overrides while keeping user settings intact", async () => {
      // 1. Setup user settings
      await repo.settings.updateSettings({ language: "hi-IN", highContrast: true });

      // 2. Add workflow and contact override
      await repo.workflows.save({
        id: "wf_demo",
        planId: "p_1",
        userGoal: "Demo",
        tasks: [],
        status: "Pending",
        createdAt: 1000,
        updatedAt: 1000,
      });
      await repo.contacts.saveContactOverride({
        id: "c_demo",
        name: "Temporary Contact",
        relationship: "Neighbor",
        phoneNumber: "+919000000000",
      });

      // 3. Clear demo data
      await repo.clearDemoData();

      // 4. Verify workflows and contacts are cleared
      const workflows = await repo.workflows.getAll();
      const contacts = await repo.contacts.getContactsOverrides();
      expect(workflows).toHaveLength(0);
      expect(contacts).toHaveLength(0);

      // 5. Verify settings remained unchanged
      const settings = await repo.settings.getSettings();
      expect(settings.language).toBe("hi-IN");
      expect(settings.highContrast).toBe(true);
    });
  });
});
