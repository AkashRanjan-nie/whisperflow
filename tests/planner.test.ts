import { describe, it, expect } from "vitest";
import { ActionType } from "../src/types/action";
import { Plan } from "../src/types/plan";
import { Task } from "../src/types/task";
import {
  parseIntent,
  buildPlan,
  validatePlan,
  applyCorrection,
  OptionalLLMExtractor,
} from "../src/planner";

describe("Layer 2: Planner & Intent Engine", () => {
  describe("1. Multi-Language Intent Parsing (Demo Scenarios)", () => {
    it("parses the benchmark multi-action sentence in English", () => {
      const sentence =
        "Call Ravi Sharma. After the call ends, WhatsApp him that I reached home. Then take a selfie and email it to Surbhi.";
      const res = parseIntent(sentence);
      expect(res.status).toBe("success");
      if (res.status !== "success") return;

      expect(res.intent.detectedLanguage).toBe("en");
      expect(res.intent.confidence).toBeGreaterThanOrEqual(0.9);
      expect(res.intent.actions).toHaveLength(4);

      expect(res.intent.actions[0]).toMatchObject({
        type: "CALL",
        contactName: "Ravi Sharma",
      });
      expect(res.intent.actions[1]).toMatchObject({
        type: "WHATSAPP",
        recipientName: "Ravi Sharma",
        message: "I reached home",
        waitForCallEnded: true,
      });
      expect(res.intent.actions[2]).toMatchObject({
        type: "PHOTO",
        mode: "selfie",
      });
      expect(res.intent.actions[3]).toMatchObject({
        type: "EMAIL",
        recipientName: "Surbhi",
        attachPhoto: true,
      });
    });

    it("parses the benchmark sentence in Hindi (Devanagari)", () => {
      const sentence =
        "रवि शर्मा को फोन करो। फोन कटने के बाद, उसे व्हाट्सएप करो कि मैं घर पहुंच गया। फिर एक सेल्फी लो और सुरभि को ईमेल करो।";
      const res = parseIntent(sentence);
      expect(res.status).toBe("success");
      if (res.status !== "success") return;

      expect(res.intent.detectedLanguage).toBe("hi");
      expect(res.intent.actions[0]).toMatchObject({
        type: "CALL",
        contactName: "रवि शर्मा",
      });
      expect(res.intent.actions[1]).toMatchObject({
        type: "WHATSAPP",
        recipientName: "रवि शर्मा",
        message: "मैं घर पहुंच गया",
        waitForCallEnded: true,
      });
      expect(res.intent.actions[2]).toMatchObject({
        type: "PHOTO",
        mode: "selfie",
      });
      expect(res.intent.actions[3]).toMatchObject({
        type: "EMAIL",
        recipientName: "सुरभि",
      });
    });

    it("parses the benchmark sentence in Hinglish", () => {
      const sentence =
        "Ravi Sharma ko call karo. Call katne ke baad, usko WhatsApp karo ki main ghar pahunch gaya. Fir ek selfie lo aur Surbhi ko email kardo.";
      const res = parseIntent(sentence);
      expect(res.status).toBe("success");
      if (res.status !== "success") return;

      expect(res.intent.detectedLanguage).toBe("hinglish");
      expect(res.intent.actions[0]).toMatchObject({
        type: "CALL",
        contactName: "Ravi Sharma",
      });
      expect(res.intent.actions[1]).toMatchObject({
        type: "WHATSAPP",
        recipientName: "Ravi Sharma",
        message: "main ghar pahunch gaya",
        waitForCallEnded: true,
      });
      expect(res.intent.actions[2]).toMatchObject({
        type: "PHOTO",
        mode: "selfie",
      });
      expect(res.intent.actions[3]).toMatchObject({
        type: "EMAIL",
        recipientName: "Surbhi",
      });
    });

    it("parses the benchmark sentence in Kannada (both script and romanized)", () => {
      // 1. Kannada script
      const knScript =
        "ರವಿ ಶರ್ಮಗೆ ಕರೆ ಮಾಡಿ. ಕರೆ ಮುಗಿದ ನಂತರ, ನಾನು ಮನೆಗೆ ತಲುಪಿದೆ ಎಂದು ಅವರಿಗೆ ವಾಟ್ಸಾಪ್ ಮಾಡಿ. ನಂತರ ಸೆಲ್ಫಿ ತೆಗೆದುಕೊಂಡು ಸುರಭಿಗೆ ಇಮೇಲ್ ಮಾಡಿ.";
      const res1 = parseIntent(knScript);
      expect(res1.status).toBe("success");
      if (res1.status === "success") {
        expect(res1.intent.detectedLanguage).toBe("kn");
        expect(res1.intent.actions[0].type).toBe("CALL");
        expect(res1.intent.actions[1].type).toBe("WHATSAPP");
        expect(res1.intent.actions[2].type).toBe("PHOTO");
        expect(res1.intent.actions[3].type).toBe("EMAIL");
      }

      // 2. Romanized Kannada
      const knRom =
        "Ravi Sharmage call madi. Call mugida nantara, nanu manege talupide anta avarige WhatsApp madi. Aamele selfie tegedu Surbhige email madi.";
      const res2 = parseIntent(knRom);
      expect(res2.status).toBe("success");
      if (res2.status === "success") {
        expect(res2.intent.detectedLanguage).toBe("kn");
        expect(res2.intent.actions[0]).toMatchObject({
          type: "CALL",
          contactName: "Ravi Sharma",
        });
        expect(res2.intent.actions[1]).toMatchObject({
          type: "WHATSAPP",
          recipientName: "Ravi Sharma",
          message: "nanu manege talupide",
        });
      }
    });
  });

  describe("2. Clarification & Low Confidence Handling", () => {
    it("returns low_confidence for unrecognized queries without guessing", () => {
      const res = parseIntent("The weather is pleasant outside today");
      expect(res.status).toBe("low_confidence");
      expect(res.needsClarification).toBe(true);
      if (res.status === "low_confidence") {
        expect(res.clarificationQuestion).toContain("call someone, send a WhatsApp message, or take a photo");
      }
    });

    it("returns needs_clarification if call command lacks a contact name", () => {
      const res = parseIntent("Please call");
      expect(res.status).toBe("needs_clarification");
      expect(res.needsClarification).toBe(true);
      if (res.status === "needs_clarification") {
        expect(res.missingEntities).toContain("contactName");
        expect(res.clarificationQuestion).toContain("Who would you like me to call?");
      }
    });

    it("returns needs_clarification if WhatsApp lacks message content", () => {
      const res = parseIntent("WhatsApp Ravi");
      expect(res.status).toBe("needs_clarification");
      if (res.status === "needs_clarification") {
        expect(res.missingEntities).toContain("message");
        expect(res.clarificationQuestion).toContain("What message would you like to WhatsApp");
      }
    });
  });

  describe("3. Plan Builder & Dependency Chain", () => {
    it("builds a plan matching the strict 10-step dependency chain for the demo sentence", () => {
      const sentence =
        "Call Ravi Sharma. After the call ends, WhatsApp him that I reached home. Then take a selfie and email it to Surbhi.";
      const parseRes = parseIntent(sentence);
      expect(parseRes.status).toBe("success");
      if (parseRes.status !== "success") return;

      const plan = buildPlan(parseRes.intent);

      const actionTypes = plan.tasks.map((t) => t.actionType);
      expect(actionTypes).toEqual([
        ActionType.CALL_CONTACT,
        ActionType.WAIT_FOR_CALL_ENDED,
        ActionType.PREPARE_WHATSAPP_MESSAGE,
        ActionType.REQUEST_APPROVAL,
        ActionType.SEND_WHATSAPP_MESSAGE,
        ActionType.CAPTURE_PHOTO,
        ActionType.PREVIEW_ATTACHMENT,
        ActionType.REQUEST_EMAIL_APPROVAL,
        ActionType.SEND_EMAIL,
        ActionType.VERIFY_COMPLETION,
      ]);

      // Verify dependencies follow sequential predecessor chain
      const sendWa = plan.tasks.find((t) => t.actionType === ActionType.SEND_WHATSAPP_MESSAGE)!;
      const reqAppr = plan.tasks.find((t) => t.actionType === ActionType.REQUEST_APPROVAL)!;
      expect(sendWa.dependsOn).toEqual([reqAppr.id]);
      expect(sendWa.requiresApproval).toBe(true);
      expect(sendWa.idempotencyKey).toBeTruthy();

      const sendEmail = plan.tasks.find((t) => t.actionType === ActionType.SEND_EMAIL)!;
      const reqEmailAppr = plan.tasks.find((t) => t.actionType === ActionType.REQUEST_EMAIL_APPROVAL)!;
      expect(sendEmail.dependsOn).toEqual([reqEmailAppr.id]);
      expect(sendEmail.requiresApproval).toBe(true);
      expect(sendEmail.idempotencyKey).toBeTruthy();
    });
  });

  describe("4. Plan Validation & Error Rejections", () => {
    it("validates a healthy built plan successfully", () => {
      const parseRes = parseIntent("Call Dr. Sharma");
      if (parseRes.status !== "success") return;

      const plan = buildPlan(parseRes.intent);
      const validation = validatePlan(plan);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it("rejects plans with unknown action types", () => {
      const invalidPlan = {
        id: "plan_bad",
        userGoal: "Do bad action",
        createdAt: Date.now(),
        tasks: [
          {
            id: "t_1",
            actionType: "HACK_BANK_ACCOUNT" as any,
            params: {},
            dependsOn: [],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_bad",
            timestamps: { createdAt: Date.now() },
          },
        ],
      };

      const res = validatePlan(invalidPlan);
      expect(res.valid).toBe(false);
      expect(res.errors.some((e) => e.code === "UNKNOWN_ACTION_TYPE")).toBe(true);
    });

    it("rejects plans with missing dependencies", () => {
      const plan: Plan = {
        id: "plan_missing_dep",
        userGoal: "Test",
        createdAt: Date.now(),
        tasks: [
          {
            id: "t_1",
            actionType: ActionType.CALL_CONTACT,
            params: {},
            dependsOn: ["non_existent_task_id"],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_1",
            timestamps: { createdAt: Date.now() },
          },
        ],
      };

      const res = validatePlan(plan);
      expect(res.valid).toBe(false);
      expect(res.errors.some((e) => e.code === "MISSING_DEPENDENCY")).toBe(true);
    });

    it("rejects circular dependency cycles", () => {
      const plan: Plan = {
        id: "plan_cycle",
        userGoal: "Test Cycle",
        createdAt: Date.now(),
        tasks: [
          {
            id: "t_1",
            actionType: ActionType.CALL_CONTACT,
            params: {},
            dependsOn: ["t_2"],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_1",
            timestamps: { createdAt: Date.now() },
          },
          {
            id: "t_2",
            actionType: ActionType.WAIT_FOR_CALL_ENDED,
            params: {},
            dependsOn: ["t_1"],
            status: "Pending",
            requiredPermissions: [],
            requiresApproval: false,
            idempotencyKey: "idem_2",
            timestamps: { createdAt: Date.now() },
          },
        ],
      };

      const res = validatePlan(plan);
      expect(res.valid).toBe(false);
      expect(res.errors.some((e) => e.code === "DEPENDENCY_CYCLE")).toBe(true);
    });

    it("rejects send tasks without upstream approval tasks", () => {
      const planWithoutApproval: Plan = {
        id: "plan_no_appr",
        userGoal: "Send WA directly",
        createdAt: Date.now(),
        tasks: [
          {
            id: "t_send",
            actionType: ActionType.SEND_WHATSAPP_MESSAGE,
            params: { recipientName: "Ravi", message: "Hi" },
            dependsOn: [],
            status: "Pending",
            requiredPermissions: ["WHATSAPP_SEND"],
            requiresApproval: false, // INVALID: sensitive task must require approval
            idempotencyKey: "idem_send",
            timestamps: { createdAt: Date.now() },
          },
        ],
      };

      const res = validatePlan(planWithoutApproval);
      expect(res.valid).toBe(false);
      expect(res.errors.some((e) => e.code === "MISSING_UPSTREAM_APPROVAL")).toBe(true);
    });
  });

  describe("5. Plan Correction Rules", () => {
    it("updates ONLY Pending tasks and leaves completed tasks untouched", () => {
      const now = Date.now();
      const plan: Plan = {
        id: "plan_corr",
        userGoal: "Call and WhatsApp",
        createdAt: now,
        tasks: [
          {
            id: "t_call",
            actionType: ActionType.CALL_CONTACT,
            params: { contactName: "Ravi Sharma" },
            dependsOn: [],
            status: "Completed", // ALREADY COMPLETED
            requiredPermissions: ["PHONE_CALL"],
            requiresApproval: false,
            idempotencyKey: "idem_1",
            timestamps: { createdAt: now, completedAt: now + 5000 },
          },
          {
            id: "t_prep_wa",
            actionType: ActionType.PREPARE_WHATSAPP_MESSAGE,
            params: { recipientName: "Ravi Sharma", message: "Reached home" },
            dependsOn: ["t_call"],
            status: "Pending",
            requiredPermissions: ["WHATSAPP_ACCESS"],
            requiresApproval: false,
            idempotencyKey: "idem_2",
            timestamps: { createdAt: now },
          },
          {
            id: "t_send_wa",
            actionType: ActionType.SEND_WHATSAPP_MESSAGE,
            params: { recipientName: "Ravi Sharma", message: "Reached home" },
            dependsOn: ["t_prep_wa"],
            status: "Pending",
            requiredPermissions: ["WHATSAPP_SEND"],
            requiresApproval: true,
            idempotencyKey: "idem_3",
            timestamps: { createdAt: now },
          },
        ],
      };

      const corrected = applyCorrection(
        plan,
        "Change message to: Arrived safely at Uncle house"
      );

      // Completed call task must NOT be modified
      expect(corrected.tasks[0].params.contactName).toBe("Ravi Sharma");
      expect(corrected.tasks[0].status).toBe("Completed");

      // Pending WhatsApp tasks must be updated
      expect(corrected.tasks[1].params.message).toBe("Arrived safely at Uncle house");
      expect(corrected.tasks[2].params.message).toBe("Arrived safely at Uncle house");
    });

    it("cancels pending photo tasks when user asks to skip photo", () => {
      const sentence = "Take a selfie and email it to Surbhi.";
      const parseRes = parseIntent(sentence);
      if (parseRes.status !== "success") return;

      const plan = buildPlan(parseRes.intent);
      const corrected = applyCorrection(plan, "Don't take photo");

      const photoTask = corrected.tasks.find((t) => t.actionType === ActionType.CAPTURE_PHOTO);
      expect(photoTask?.status).toBe("Cancelled");
    });
  });

  describe("6. Optional LLM Extractor Interface", () => {
    it("returns key_not_set status when LLM_API_KEY is missing without throwing", async () => {
      const extractor = new OptionalLLMExtractor(undefined);
      expect(extractor.isAvailable()).toBe(false);

      const result = await extractor.extractPlan("Call Ravi");
      expect(result.status).toBe("key_not_set");
      if (result.status === "key_not_set") {
        expect(result.message).toContain("LLM_API_KEY is not set");
      }
    });
  });
});
