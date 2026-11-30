import { EventBus, globalEventBus } from "../core/eventBus";
import { ActionType } from "../types/action";
import { Adapter, AdapterHealth, AdapterMode, AdapterResult } from "../types/adapter";
import { AppEventType } from "../types/event";
import { Task } from "../types/task";
import { failureInjection } from "./failureInjection";

export class WhatsAppAdapter implements Adapter {
  public readonly id = "whatsapp_adapter";
  public readonly mode: AdapterMode = "SIMULATED";
  public readonly capabilities = ["whatsapp"];
  private eventBus: EventBus;

  constructor(eventBus?: EventBus) {
    this.eventBus = eventBus ?? globalEventBus;
  }

  public async execute(task: Task): Promise<AdapterResult> {
    failureInjection.checkFailure(this.id, task.actionType);

    const recipient = (task.params.recipientName as string) || "Contact";
    const message = (task.params.message as string) || "";

    if (task.actionType === ActionType.PREPARE_WHATSAPP_MESSAGE) {
      this.eventBus.publish(AppEventType.MESSAGE_PREPARED, {
        recipient,
        messagePreview: message.substring(0, 80),
      });

      return {
        success: true,
        simulated: true,
        data: {
          status: "simulated_draft_prepared",
          recipient,
          message,
          mode: "SIMULATED",
          timestamp: Date.now(),
        },
      };
    }

    if (task.actionType === ActionType.SEND_WHATSAPP_MESSAGE) {
      const messageId = `sim_wa_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

      // Publish event for simulated UI / dev panel
      this.eventBus.publish(AppEventType.MESSAGE_SENT, {
        recipient,
        messageId,
      });

      return {
        success: true,
        simulated: true, // NEVER claim real delivery
        data: {
          status: "simulated_delivered",
          messageId,
          recipient,
          message,
          mode: "SIMULATED",
          notice: "Delivered to SARA WhatsApp simulation sandbox. No real WhatsApp API invoked.",
          timestamp: Date.now(),
        },
      };
    }

    return {
      success: true,
      simulated: true,
      data: { status: "acknowledged", action: task.actionType },
    };
  }

  public async healthCheck(): Promise<AdapterHealth> {
    return {
      healthy: true,
      message: "WhatsApp simulation sandbox online.",
      checkedAt: Date.now(),
    };
  }
}
