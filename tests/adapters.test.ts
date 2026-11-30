import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { EventBus } from "../src/core/eventBus";
import { createSaraRepository } from "../src/core/store";
import { SEED_CONTACTS, searchSeedContacts } from "../src/data/seedContacts";
import { AdapterRegistry, WorkflowOrchestrator } from "../src/engine";
import { NetworkFailureError, PermissionDeniedError } from "../src/engine/errors";
import {
  CameraAdapter,
  ContactsAdapter,
  EmailAdapter,
  failureInjection,
  initializeDefaultAdapters,
  PhoneAdapter,
  WhatsAppAdapter,
} from "../src/adapters";
import { ActionType } from "../src/types/action";
import { AppEventType } from "../src/types/event";
import { Task } from "../src/types/task";
import { Plan } from "../src/types/plan";

describe("Layer 4: Adapters & Seed Data", () => {
  let eventBus: EventBus;
  let registry: AdapterRegistry;

  beforeEach(() => {
    eventBus = new EventBus();
    registry = new AdapterRegistry();
    failureInjection.reset();
  });

  afterEach(() => {
    failureInjection.reset();
  });

  describe("1. Adapter Interface & Capabilities Compliance", () => {
    it("all five adapters implement the Adapter interface and report valid modes", async () => {
      const contacts = new ContactsAdapter(undefined, eventBus);
      const phone = new PhoneAdapter(eventBus);
      const whatsapp = new WhatsAppAdapter(eventBus);
      const camera = new CameraAdapter(eventBus);
      const email = new EmailAdapter(eventBus);

      const adapters = [contacts, phone, whatsapp, camera, email];

      for (const adapter of adapters) {
        expect(adapter.id).toBeTruthy();
        expect(["REAL", "SIMULATED", "UNAVAILABLE"]).toContain(adapter.mode);
        expect(adapter.capabilities.length).toBeGreaterThan(0);

        const health = await adapter.healthCheck();
        expect(health.healthy).toBe(true);
      }
    });
  });

  describe("2. Seed Contacts & Duplicate Disambiguation", () => {
    it("contains two distinct Ravi Sharma entries distinguishable by city and relationship", () => {
      const raviMatches = searchSeedContacts("Ravi Sharma");
      expect(raviMatches).toHaveLength(2);

      const son = raviMatches.find((c) => c.relationship.includes("Son"));
      const accountant = raviMatches.find((c) => c.relationship.includes("Accountant"));

      expect(son).toBeDefined();
      expect(son?.city).toBe("New Delhi");
      expect(son?.phoneNumber).toBe("+91 98765 43210");

      expect(accountant).toBeDefined();
      expect(accountant?.city).toBe("Mumbai");
      expect(accountant?.phoneNumber).toBe("+91 98111 22233");
    });

    it("finds Surbhi with valid email and phone number", () => {
      const matches = searchSeedContacts("Surbhi");
      expect(matches).toHaveLength(1);
      expect(matches[0].name).toBe("Surbhi");
      expect(matches[0].email).toBe("surbhi@example.com");
      expect(matches[0].relationship).toContain("Daughter-in-law");
    });

    it("includes Hindi and Kannada contacts", () => {
      const ramesh = searchSeedContacts("Ramesh Gowda");
      expect(ramesh).toHaveLength(1);
      expect(ramesh[0].relationship).toContain("Grandson");

      const doctor = searchSeedContacts("Dr. Arvind Sharma");
      expect(doctor).toHaveLength(1);
      expect(doctor[0].relationship).toContain("Family Doctor");
    });

    it("ContactsAdapter returns all matches and emits CONTACT_SELECTED on single match", async () => {
      const contactsAdapter = new ContactsAdapter(undefined, eventBus);
      let selectedContact = "";

      eventBus.subscribe(AppEventType.CONTACT_SELECTED, (evt) => {
        selectedContact = evt.payload.contactName;
      });

      const task: Task = {
        id: "t_search_single",
        actionType: ActionType.CALL_CONTACT,
        params: { query: "Surbhi" },
        dependsOn: [],
        status: "Pending",
        requiredPermissions: [],
        requiresApproval: false,
        idempotencyKey: "idem_search_1",
        timestamps: { createdAt: Date.now() },
      };

      const res = await contactsAdapter.execute(task);
      expect(res.success).toBe(true);
      expect((res.data as any).matches).toHaveLength(1);
      expect(selectedContact).toBe("Surbhi");

      // Now search duplicate "Ravi"
      const dupTask: Task = {
        ...task,
        id: "t_search_dup",
        params: { query: "Ravi Sharma" },
      };

      const dupRes = await contactsAdapter.execute(dupTask);
      expect((dupRes.data as any).hasDuplicates).toBe(true);
      expect((dupRes.data as any).matches).toHaveLength(2);
    });
  });

  describe("3. Simulated Adapters: Phone, WhatsApp, and Email", () => {
    it("PhoneAdapter emits CALL_STARTED and explicitly reports simulated: true", async () => {
      const phone = new PhoneAdapter(eventBus);
      let callStarted = false;

      eventBus.subscribe(AppEventType.CALL_STARTED, () => {
        callStarted = true;
      });

      const task: Task = {
        id: "t_call_test",
        actionType: ActionType.CALL_CONTACT,
        params: { contactName: "Ravi Sharma", phoneNumber: "+91 98765 43210" },
        dependsOn: [],
        status: "Pending",
        requiredPermissions: ["PHONE_CALL"],
        requiresApproval: false,
        idempotencyKey: "idem_call_test",
        timestamps: { createdAt: Date.now() },
      };

      const res = await phone.execute(task);
      expect(res.success).toBe(true);
      expect(res.simulated).toBe(true);
      expect(callStarted).toBe(true);
      expect((res.data as any).contactName).toBe("Ravi Sharma");
    });

    it("WhatsAppAdapter emits MESSAGE_PREPARED and MESSAGE_SENT with simulated: true", async () => {
      const wa = new WhatsAppAdapter(eventBus);
      const events: string[] = [];

      eventBus.subscribe(AppEventType.MESSAGE_PREPARED, () => {
        events.push("PREPARED");
      });
      eventBus.subscribe(AppEventType.MESSAGE_SENT, () => {
        events.push("SENT");
      });

      const prepTask: Task = {
        id: "t_wa_prep",
        actionType: ActionType.PREPARE_WHATSAPP_MESSAGE,
        params: { recipientName: "Ravi Sharma", message: "Reached home safely" },
        dependsOn: [],
        status: "Pending",
        requiredPermissions: [],
        requiresApproval: false,
        idempotencyKey: "idem_prep",
        timestamps: { createdAt: Date.now() },
      };

      const prepRes = await wa.execute(prepTask);
      expect(prepRes.success).toBe(true);
      expect(prepRes.simulated).toBe(true);

      const sendTask: Task = {
        ...prepTask,
        id: "t_wa_send",
        actionType: ActionType.SEND_WHATSAPP_MESSAGE,
      };

      const sendRes = await wa.execute(sendTask);
      expect(sendRes.success).toBe(true);
      expect(sendRes.simulated).toBe(true);
      expect((sendRes.data as any).notice).toContain("No real WhatsApp API invoked");
      expect(events).toEqual(["PREPARED", "SENT"]);
    });

    it("EmailAdapter emits EMAIL_SENT and never claims real delivery", async () => {
      const email = new EmailAdapter(eventBus);
      let emailSent = false;

      eventBus.subscribe(AppEventType.EMAIL_SENT, () => {
        emailSent = true;
      });

      const task: Task = {
        id: "t_email_test",
        actionType: ActionType.SEND_EMAIL,
        params: { recipientEmail: "surbhi@example.com", subject: "Selfie", attachPhoto: true },
        dependsOn: [],
        status: "Pending",
        requiredPermissions: [],
        requiresApproval: true,
        idempotencyKey: "idem_email_test",
        timestamps: { createdAt: Date.now() },
      };

      const res = await email.execute(task);
      expect(res.success).toBe(true);
      expect(res.simulated).toBe(true);
      expect(emailSent).toBe(true);
      expect((res.data as any).notice).toContain("No external SMTP/API invoked");
    });
  });

  describe("4. CameraAdapter: Fallbacks and Permission Denied", () => {
    it("falls back to sample image when mediaDevices is unavailable and emits PHOTO_CAPTURED", async () => {
      const camera = new CameraAdapter(eventBus);
      let photoCapturedId = "";

      eventBus.subscribe(AppEventType.PHOTO_CAPTURED, (evt) => {
        photoCapturedId = evt.payload.photoId;
      });

      const task: Task = {
        id: "t_photo",
        actionType: ActionType.CAPTURE_PHOTO,
        params: { mode: "selfie" },
        dependsOn: [],
        status: "Pending",
        requiredPermissions: ["CAMERA"],
        requiresApproval: false,
        idempotencyKey: "idem_photo",
        timestamps: { createdAt: Date.now() },
      };

      const res = await camera.execute(task);
      expect(res.success).toBe(true);
      expect((res.data as any).dataUrl).toContain("data:image/svg+xml");
      expect(photoCapturedId).toBeTruthy();
    });

    it("throws PermissionDeniedError with safe alternative when camera permission is denied", async () => {
      const camera = new CameraAdapter(eventBus);
      failureInjection.enablePermissionDenied("camera_adapter", ActionType.CAPTURE_PHOTO);

      const task: Task = {
        id: "t_photo_denied",
        actionType: ActionType.CAPTURE_PHOTO,
        params: { mode: "selfie" },
        dependsOn: [],
        status: "Pending",
        requiredPermissions: ["CAMERA"],
        requiresApproval: false,
        idempotencyKey: "idem_photo_denied",
        timestamps: { createdAt: Date.now() },
      };

      await expect(camera.execute(task)).rejects.toThrow(PermissionDeniedError);
      try {
        await camera.execute(task);
      } catch (err) {
        expect(err).toBeInstanceOf(PermissionDeniedError);
        expect((err as PermissionDeniedError).suggestedSafeAlternative).toContain("prominent permission request prompt");
      }
    });
  });

  describe("5. Failure Injection Hook (Network Failure Scenario)", () => {
    it("injects NetworkFailureError when enabled and recovers when disabled", async () => {
      const wa = new WhatsAppAdapter(eventBus);

      const task: Task = {
        id: "t_wa_fail",
        actionType: ActionType.SEND_WHATSAPP_MESSAGE,
        params: { recipientName: "Ravi", message: "Hi" },
        dependsOn: [],
        status: "Pending",
        requiredPermissions: [],
        requiresApproval: true,
        idempotencyKey: "idem_fail",
        timestamps: { createdAt: Date.now() },
      };

      // 1. Normal execution
      const normalRes = await wa.execute(task);
      expect(normalRes.success).toBe(true);

      // 2. Enable failure injection
      failureInjection.enableNetworkFailure("whatsapp_adapter");
      await expect(wa.execute(task)).rejects.toThrow(NetworkFailureError);

      try {
        await wa.execute(task);
      } catch (err) {
        expect(err).toBeInstanceOf(NetworkFailureError);
        expect((err as NetworkFailureError).suggestedSafeAlternative).toContain("browser storage");
      }

      // 3. Disable failure injection -> resumes normal execution
      failureInjection.disableNetworkFailure();
      const recoveredRes = await wa.execute(task);
      expect(recoveredRes.success).toBe(true);
    });
  });

  describe("6. Integration: Adapters with Layer 3 Workflow Orchestrator", () => {
    it("executes the full demo plan with all five adapters registered", async () => {
      const { registry: initRegistry } = initializeDefaultAdapters(registry);
      const orchestrator = new WorkflowOrchestrator(initRegistry, undefined, eventBus);

      const now = Date.now();
      const plan: Plan = {
        id: "plan_full_demo",
        userGoal: "Call Ravi, WhatsApp him, take selfie, and email Surbhi",
        createdAt: now,
        tasks: [
          {
            id: "t_call",
            actionType: ActionType.CALL_CONTACT,
            params: { contactName: "Ravi Sharma" },
            dependsOn: [],
            status: "Pending",
            requiredPermissions: ["PHONE_CALL"],
            requiresApproval: false,
            idempotencyKey: "idem_call_full",
            timestamps: { createdAt: now },
          },
          {
            id: "t_wait",
            actionType: ActionType.WAIT_FOR_CALL_ENDED,
            params: { contactName: "Ravi Sharma" },
            dependsOn: ["t_call"],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_wait_full",
            timestamps: { createdAt: now },
          },
          {
            id: "t_prep_wa",
            actionType: ActionType.PREPARE_WHATSAPP_MESSAGE,
            params: { recipientName: "Ravi Sharma", message: "Reached home" },
            dependsOn: ["t_wait"],
            status: "Pending",
            requiredPermissions: ["WHATSAPP_ACCESS"],
            requiresApproval: false,
            idempotencyKey: "idem_prep_full",
            timestamps: { createdAt: now },
          },
          {
            id: "t_appr_wa",
            actionType: ActionType.REQUEST_APPROVAL,
            params: { summary: "Send WhatsApp to Ravi Sharma" },
            dependsOn: ["t_prep_wa"],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_appr_full",
            timestamps: { createdAt: now },
          },
          {
            id: "t_send_wa",
            actionType: ActionType.SEND_WHATSAPP_MESSAGE,
            params: { recipientName: "Ravi Sharma", message: "Reached home" },
            dependsOn: ["t_appr_wa"],
            status: "Pending",
            requiredPermissions: ["WHATSAPP_SEND"],
            requiresApproval: true,
            idempotencyKey: "idem_send_full",
            timestamps: { createdAt: now },
          },
          {
            id: "t_photo",
            actionType: ActionType.CAPTURE_PHOTO,
            params: { mode: "selfie" },
            dependsOn: ["t_send_wa"],
            status: "Pending",
            requiredPermissions: ["CAMERA"],
            requiresApproval: false,
            idempotencyKey: "idem_photo_full",
            timestamps: { createdAt: now },
          },
          {
            id: "t_email",
            actionType: ActionType.SEND_EMAIL,
            params: { recipientEmail: "surbhi@example.com", subject: "Selfie" },
            dependsOn: ["t_photo"],
            status: "Pending",
            requiredPermissions: ["EMAIL_SEND"],
            requiresApproval: true,
            idempotencyKey: "idem_email_full",
            timestamps: { createdAt: now },
          },
          {
            id: "t_verify",
            actionType: ActionType.VERIFY_COMPLETION,
            params: {},
            dependsOn: ["t_email"],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_verify_full",
            timestamps: { createdAt: now },
          },
        ],
      };

      const wf = await orchestrator.startPlan(plan);
      await new Promise((r) => setTimeout(r, 40));

      // 1. Call finished, simulate CALL_ENDED
      eventBus.publish(AppEventType.CALL_ENDED, {
        contactId: "Ravi Sharma",
        durationSeconds: 65,
        callOutcome: "completed",
      });
      await new Promise((r) => setTimeout(r, 40));

      // 2. WhatsApp approval requested, simulate APPROVAL_GRANTED
      eventBus.publish(AppEventType.APPROVAL_GRANTED, {
        taskId: "t_appr_wa",
        actionType: "REQUEST_APPROVAL",
        summary: "Send WhatsApp to Ravi Sharma",
        timestamp: Date.now(),
      });
      await new Promise((r) => setTimeout(r, 60));

      // Verify all tasks in the full pipeline achieved Completed status
      const updatedWf = await orchestrator.getWorkflow(wf.id);
      expect(updatedWf?.status).toBe("Completed");
      for (const task of updatedWf!.tasks) {
        expect(task.status).toBe("Completed");
      }
    });
  });
});
