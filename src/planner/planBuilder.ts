import { ActionType } from "../types/action";
import { Plan } from "../types/plan";
import { Task } from "../types/task";
import {
  CallActionDetails,
  EmailActionDetails,
  ParsedIntent,
  PhotoActionDetails,
  WhatsAppActionDetails,
} from "./types";

/**
 * Generate a collision-resistant idempotency key.
 */
function createIdempotencyKey(actionType: ActionType, identifier: string): string {
  const hash = Math.random().toString(36).substring(2, 8);
  return `idem_${actionType.toLowerCase()}_${identifier.replace(/[^a-zA-Z0-9]/g, "_")}_${hash}`;
}

/**
 * Build a structured execution plan from a parsed user intent.
 * Enforces the strict dependency chain:
 * CALL_CONTACT → WAIT_FOR_CALL_ENDED → PREPARE_WHATSAPP_MESSAGE → REQUEST_APPROVAL →
 * SEND_WHATSAPP_MESSAGE → CAPTURE_PHOTO → PREVIEW_ATTACHMENT → REQUEST_EMAIL_APPROVAL →
 * SEND_EMAIL → VERIFY_COMPLETION.
 */
export function buildPlan(intent: ParsedIntent): Plan {
  const tasks: Task[] = [];
  const now = Date.now();
  let lastTaskId: string | null = null;

  // Find individual actions from intent
  const callAction = intent.actions.find(
    (a): a is CallActionDetails => a.type === "CALL"
  );
  const waAction = intent.actions.find(
    (a): a is WhatsAppActionDetails => a.type === "WHATSAPP"
  );
  const photoAction = intent.actions.find(
    (a): a is PhotoActionDetails => a.type === "PHOTO"
  );
  const emailAction = intent.actions.find(
    (a): a is EmailActionDetails => a.type === "EMAIL"
  );

  // 1. CALL_CONTACT
  if (callAction) {
    const callTaskId = `task_call_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const callTask: Task = {
      id: callTaskId,
      actionType: ActionType.CALL_CONTACT,
      params: {
        contactName: callAction.contactName,
        phoneNumber: callAction.phoneNumber,
        prompt: `Call ${callAction.contactName}`,
      },
      dependsOn: lastTaskId ? [lastTaskId] : [],
      status: "Pending",
      requiredPermissions: ["PHONE_CALL"],
      requiresApproval: false,
      retryPolicy: { maxRetries: 2, currentRetryCount: 0, backoffMs: 1000 },
      idempotencyKey: createIdempotencyKey(ActionType.CALL_CONTACT, callAction.contactName),
      timestamps: { createdAt: now },
    };
    tasks.push(callTask);
    lastTaskId = callTaskId;

    // 2. WAIT_FOR_CALL_ENDED
    const waitCallId = `task_wait_call_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const waitCallTask: Task = {
      id: waitCallId,
      actionType: ActionType.WAIT_FOR_CALL_ENDED,
      params: {
        contactName: callAction.contactName,
      },
      dependsOn: [callTaskId],
      status: "Pending",
      requiredPermissions: [],
      requiresApproval: false,
      idempotencyKey: createIdempotencyKey(ActionType.WAIT_FOR_CALL_ENDED, callAction.contactName),
      timestamps: { createdAt: now },
    };
    tasks.push(waitCallTask);
    lastTaskId = waitCallId;
  }

  // 3. PREPARE_WHATSAPP_MESSAGE
  if (waAction) {
    const prepWaId = `task_prep_wa_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const prepWaTask: Task = {
      id: prepWaId,
      actionType: ActionType.PREPARE_WHATSAPP_MESSAGE,
      params: {
        recipientName: waAction.recipientName,
        message: waAction.message,
      },
      dependsOn: lastTaskId ? [lastTaskId] : [],
      status: "Pending",
      requiredPermissions: ["WHATSAPP_ACCESS"],
      requiresApproval: false,
      idempotencyKey: createIdempotencyKey(ActionType.PREPARE_WHATSAPP_MESSAGE, waAction.recipientName),
      timestamps: { createdAt: now },
    };
    tasks.push(prepWaTask);
    lastTaskId = prepWaId;

    // 4. REQUEST_APPROVAL (for WhatsApp)
    const reqApprId = `task_req_approval_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const reqApprTask: Task = {
      id: reqApprId,
      actionType: ActionType.REQUEST_APPROVAL,
      params: {
        targetAction: ActionType.SEND_WHATSAPP_MESSAGE,
        recipient: waAction.recipientName,
        preview: waAction.message,
        summary: `Send WhatsApp to ${waAction.recipientName}: "${waAction.message}"`,
      },
      dependsOn: [prepWaId],
      status: "Pending",
      requiredPermissions: [],
      requiresApproval: false,
      idempotencyKey: createIdempotencyKey(ActionType.REQUEST_APPROVAL, waAction.recipientName),
      timestamps: { createdAt: now },
    };
    tasks.push(reqApprTask);
    lastTaskId = reqApprId;

    // 5. SEND_WHATSAPP_MESSAGE (Sensitive task: requiresApproval = true)
    const sendWaId = `task_send_wa_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const sendWaTask: Task = {
      id: sendWaId,
      actionType: ActionType.SEND_WHATSAPP_MESSAGE,
      params: {
        recipientName: waAction.recipientName,
        message: waAction.message,
      },
      dependsOn: [reqApprId],
      status: "Pending",
      requiredPermissions: ["WHATSAPP_SEND"],
      requiresApproval: true, // Sensitive operation
      retryPolicy: { maxRetries: 2, currentRetryCount: 0, backoffMs: 1500 },
      idempotencyKey: createIdempotencyKey(ActionType.SEND_WHATSAPP_MESSAGE, waAction.recipientName),
      timestamps: { createdAt: now },
    };
    tasks.push(sendWaTask);
    lastTaskId = sendWaId;
  }

  // 6. CAPTURE_PHOTO
  if (photoAction) {
    const photoId = `task_photo_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const photoTask: Task = {
      id: photoId,
      actionType: ActionType.CAPTURE_PHOTO,
      params: {
        mode: photoAction.mode,
      },
      dependsOn: lastTaskId ? [lastTaskId] : [],
      status: "Pending",
      requiredPermissions: ["CAMERA"],
      requiresApproval: false,
      idempotencyKey: createIdempotencyKey(ActionType.CAPTURE_PHOTO, photoAction.mode),
      timestamps: { createdAt: now },
    };
    tasks.push(photoTask);
    lastTaskId = photoId;

    // 7. PREVIEW_ATTACHMENT
    const previewId = `task_preview_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const previewTask: Task = {
      id: previewId,
      actionType: ActionType.PREVIEW_ATTACHMENT,
      params: {
        attachmentType: "photo",
      },
      dependsOn: [photoId],
      status: "Pending",
      requiredPermissions: [],
      requiresApproval: false,
      idempotencyKey: createIdempotencyKey(ActionType.PREVIEW_ATTACHMENT, "selfie"),
      timestamps: { createdAt: now },
    };
    tasks.push(previewTask);
    lastTaskId = previewId;
  }

  // 8. REQUEST_EMAIL_APPROVAL & 9. SEND_EMAIL
  if (emailAction) {
    const reqEmailApprId = `task_req_email_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const reqEmailApprTask: Task = {
      id: reqEmailApprId,
      actionType: ActionType.REQUEST_EMAIL_APPROVAL,
      params: {
        recipientName: emailAction.recipientName,
        recipientEmail: emailAction.recipientEmail,
        subject: emailAction.subject ?? "Photo from SARA",
        attachPhoto: emailAction.attachPhoto ?? true,
        summary: `Email photo to ${emailAction.recipientName}`,
      },
      dependsOn: lastTaskId ? [lastTaskId] : [],
      status: "Pending",
      requiredPermissions: [],
      requiresApproval: false,
      idempotencyKey: createIdempotencyKey(ActionType.REQUEST_EMAIL_APPROVAL, emailAction.recipientName),
      timestamps: { createdAt: now },
    };
    tasks.push(reqEmailApprTask);
    lastTaskId = reqEmailApprId;

    // 9. SEND_EMAIL (Sensitive task: requiresApproval = true)
    const sendEmailId = `task_send_email_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const sendEmailTask: Task = {
      id: sendEmailId,
      actionType: ActionType.SEND_EMAIL,
      params: {
        recipientName: emailAction.recipientName,
        recipientEmail: emailAction.recipientEmail,
        subject: emailAction.subject ?? "Photo from SARA",
        attachPhoto: emailAction.attachPhoto ?? true,
      },
      dependsOn: [reqEmailApprId],
      status: "Pending",
      requiredPermissions: ["EMAIL_SEND"],
      requiresApproval: true, // Sensitive operation
      retryPolicy: { maxRetries: 2, currentRetryCount: 0, backoffMs: 2000 },
      idempotencyKey: createIdempotencyKey(ActionType.SEND_EMAIL, emailAction.recipientName),
      timestamps: { createdAt: now },
    };
    tasks.push(sendEmailTask);
    lastTaskId = sendEmailId;
  }

  // 10. VERIFY_COMPLETION
  const verifyId = `task_verify_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const verifyTask: Task = {
    id: verifyId,
    actionType: ActionType.VERIFY_COMPLETION,
    params: {
      summary: `Completed actions for goal: ${intent.userGoalSummary}`,
      totalTasks: tasks.length + 1,
    },
    dependsOn: lastTaskId ? [lastTaskId] : [],
    status: "Pending",
    requiredPermissions: [],
    requiresApproval: false,
    idempotencyKey: createIdempotencyKey(ActionType.VERIFY_COMPLETION, intent.id),
    timestamps: { createdAt: now },
  };
  tasks.push(verifyTask);

  return {
    id: `plan_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    userGoal: intent.userGoalSummary,
    tasks,
    createdAt: now,
    confidenceScore: intent.confidence,
  };
}
