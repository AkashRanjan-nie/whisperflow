import { ActionType } from "../types/action";
import { Plan } from "../types/plan";
import { Task } from "../types/task";

/**
 * Apply user voice/text corrections to a plan.
 * Strict Constraint: Modifies ONLY tasks with status === "Pending".
 * Tasks with status === "Completed", "Running", or "Failed" are NEVER modified.
 */
export function applyCorrection(plan: Plan, correctionText: string): Plan {
  const text = correctionText.trim();
  if (!text) {
    return plan;
  }

  // Deep clone tasks
  const updatedTasks: Task[] = plan.tasks.map((task) => ({
    ...task,
    params: { ...task.params },
    dependsOn: [...task.dependsOn],
    timestamps: { ...task.timestamps },
  }));

  const lower = text.toLowerCase();

  // 1. Detect Message Change:
  // "change message to ...", "message should be ...", "message badal ke ... kardo"
  const msgMatch = text.match(/(?:change|update|set)?\s*message\s*(?:to|should be|is)?\s*[:"']?(.+?)["']?$/i) ||
    text.match(/संदेश\s*(?:बदल\s*कर|होगा)?\s*[:"']?(.+?)["']?$/) ||
    text.match(/message\s*badal\s*ke\s*(.+?)(?:\s*kardo|\s*kijiye|$)/i);

  if (msgMatch && msgMatch[1]) {
    const newMessage = msgMatch[1].trim().replace(/^["']|["']$/g, "");
    for (const task of updatedTasks) {
      if (task.status === "Pending") {
        if (
          task.actionType === ActionType.PREPARE_WHATSAPP_MESSAGE ||
          task.actionType === ActionType.SEND_WHATSAPP_MESSAGE
        ) {
          task.params = { ...task.params, message: newMessage };
        } else if (task.actionType === ActionType.REQUEST_APPROVAL) {
          task.params = {
            ...task.params,
            preview: newMessage,
            summary: `Send WhatsApp to ${task.params.recipient ?? "Contact"}: "${newMessage}"`,
          };
        }
      }
    }
  }

  // 2. Detect Contact / Recipient Change:
  // "call <Name> instead", "change contact to <Name>", "send to <Name> instead"
  const contactMatch = text.match(/(?:call|contact|recipient|to)\s+([A-Z][a-zA-Z\s.]+?)(?:\s+instead|\s*$)/i) ||
    text.match(/change\s+(?:contact|call|recipient)\s+to\s+([A-Z][a-zA-Z\s.]+)/i);

  if (contactMatch && contactMatch[1]) {
    const newContact = contactMatch[1].trim();

    // Check if it specifies email recipient
    const isEmailRecipient = /email/i.test(text);

    for (const task of updatedTasks) {
      if (task.status === "Pending") {
        if (isEmailRecipient) {
          if (
            task.actionType === ActionType.REQUEST_EMAIL_APPROVAL ||
            task.actionType === ActionType.SEND_EMAIL
          ) {
            task.params = { ...task.params, recipientName: newContact };
          }
        } else {
          if (
            task.actionType === ActionType.CALL_CONTACT ||
            task.actionType === ActionType.WAIT_FOR_CALL_ENDED
          ) {
            task.params = { ...task.params, contactName: newContact };
          } else if (
            task.actionType === ActionType.PREPARE_WHATSAPP_MESSAGE ||
            task.actionType === ActionType.SEND_WHATSAPP_MESSAGE
          ) {
            task.params = { ...task.params, recipientName: newContact };
          } else if (task.actionType === ActionType.REQUEST_APPROVAL) {
            task.params = { ...task.params, recipient: newContact };
          }
        }
      }
    }
  }

  // 3. Detect Cancellation of Photo / Email sub-action:
  // "don't take photo", "skip selfie", "photo cancel karo", "email mat bhejo"
  const isSkipPhoto =
    /\b(don't|do not|skip|cancel|no)\b.*?\b(photo|selfie|picture)\b/i.test(text) ||
    /फोटो\s*(?:मत|कैंसिल|रद्द)/.test(text);

  if (isSkipPhoto) {
    for (const task of updatedTasks) {
      if (task.status === "Pending") {
        if (
          task.actionType === ActionType.CAPTURE_PHOTO ||
          task.actionType === ActionType.PREVIEW_ATTACHMENT ||
          task.actionType === ActionType.REQUEST_EMAIL_APPROVAL ||
          task.actionType === ActionType.SEND_EMAIL
        ) {
          task.status = "Cancelled";
        }
      }
    }
  }

  return {
    ...plan,
    tasks: updatedTasks,
  };
}
