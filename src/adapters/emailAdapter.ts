import { EventBus, globalEventBus } from "../core/eventBus";
import { ActionType } from "../types/action";
import { Adapter, AdapterHealth, AdapterMode, AdapterResult } from "../types/adapter";
import { AppEventType } from "../types/event";
import { Task } from "../types/task";
import { failureInjection } from "./failureInjection";

export class EmailAdapter implements Adapter {
  public readonly id = "email_adapter";
  public readonly mode: AdapterMode = "SIMULATED";
  public readonly capabilities = ["email"];
  private eventBus: EventBus;

  constructor(eventBus?: EventBus) {
    this.eventBus = eventBus ?? globalEventBus;
  }

  public async execute(task: Task): Promise<AdapterResult> {
    failureInjection.checkFailure(this.id, task.actionType);

    const recipient =
      (task.params.recipientEmail as string) ||
      (task.params.recipientName as string) ||
      "recipient@example.com";
    const subject = (task.params.subject as string) || "Message from SARA";
    const attachPhoto = Boolean(task.params.attachPhoto);

    if (task.actionType === ActionType.REQUEST_EMAIL_APPROVAL) {
      this.eventBus.publish(AppEventType.EMAIL_PREPARED, {
        recipient,
        subject,
      });

      return {
        success: true,
        simulated: true,
        data: {
          status: "simulated_email_prepared",
          recipient,
          subject,
          attachPhoto,
          mode: "SIMULATED",
          timestamp: Date.now(),
        },
      };
    }

    if (task.actionType === ActionType.SEND_EMAIL) {
      const emailId = `sim_email_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

      this.eventBus.publish(AppEventType.EMAIL_SENT, {
        recipient,
        emailId,
      });

      return {
        success: true,
        simulated: true, // NEVER claim real delivery
        data: {
          status: "simulated_delivered",
          emailId,
          recipient,
          subject,
          hasAttachment: attachPhoto,
          mode: "SIMULATED",
          notice: "Delivered to SARA Email sandbox. No external SMTP/API invoked.",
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
      message: "Email simulation sandbox online.",
      checkedAt: Date.now(),
    };
  }
}
