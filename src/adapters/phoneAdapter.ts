import { EventBus, globalEventBus } from "../core/eventBus";
import { ActionType } from "../types/action";
import { Adapter, AdapterHealth, AdapterMode, AdapterResult } from "../types/adapter";
import { AppEventType } from "../types/event";
import { Task } from "../types/task";
import { failureInjection } from "./failureInjection";

export class PhoneAdapter implements Adapter {
  public readonly id = "phone_adapter";
  public readonly mode: AdapterMode = "SIMULATED";
  public readonly capabilities = ["phone", "call"];
  private eventBus: EventBus;

  constructor(eventBus?: EventBus) {
    this.eventBus = eventBus ?? globalEventBus;
  }

  public async execute(task: Task): Promise<AdapterResult> {
    failureInjection.checkFailure(this.id, task.actionType);

    const contactName = (task.params.contactName as string) || "Unknown Contact";
    const phoneNumber = (task.params.phoneNumber as string) || "+91 98765 43210";

    if (task.actionType === ActionType.CALL_CONTACT) {
      // Notify the system and simulated UI that a call has started
      this.eventBus.publish(AppEventType.CALL_STARTED, {
        contactId: contactName,
      });

      return {
        success: true,
        simulated: true, // NEVER claim real delivery
        data: {
          status: "simulated_call_initiated",
          contactName,
          phoneNumber,
          mode: "SIMULATED",
          message: "Simulated voice call connected via SARA demo sandbox.",
          timestamp: Date.now(),
        },
      };
    }

    if (task.actionType === ActionType.WAIT_FOR_CALL_ENDED) {
      return {
        success: true,
        simulated: true,
        data: {
          status: "call_ended_verified",
          simulated: true,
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
      message: "Phone simulation adapter ready (Demo mode).",
      checkedAt: Date.now(),
    };
  }
}
