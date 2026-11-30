import { ActionType } from "../types/action";
import { Adapter } from "../types/adapter";

export class AdapterRegistry {
  private adapters: Map<string, Adapter> = new Map();
  private actionMapping: Map<ActionType, string> = new Map();

  /**
   * Register an adapter with its supported capabilities.
   * Optionally associate specific ActionTypes directly with this adapter.
   */
  public register(adapter: Adapter, supportedActions?: ActionType[]): void {
    this.adapters.set(adapter.id, adapter);

    if (supportedActions) {
      for (const action of supportedActions) {
        this.actionMapping.set(action, adapter.id);
      }
    } else {
      // Auto-map based on adapter capabilities
      this.autoMapCapabilities(adapter);
    }
  }

  public unregister(adapterId: string): void {
    this.adapters.delete(adapterId);
    for (const [action, id] of this.actionMapping.entries()) {
      if (id === adapterId) {
        this.actionMapping.delete(action);
      }
    }
  }

  public getAdapterForAction(actionType: ActionType): Adapter | null {
    const adapterId = this.actionMapping.get(actionType);
    if (adapterId) {
      const adapter = this.adapters.get(adapterId);
      if (adapter) return adapter;
    }

    // Fallback: look for capability match
    const actionStr = actionType.toLowerCase();
    for (const adapter of this.adapters.values()) {
      for (const cap of adapter.capabilities) {
        const capLower = cap.toLowerCase();
        if (
          actionStr.includes(capLower) ||
          (capLower === "phone" && actionType === ActionType.CALL_CONTACT) ||
          (capLower === "whatsapp" && (actionType === ActionType.PREPARE_WHATSAPP_MESSAGE || actionType === ActionType.SEND_WHATSAPP_MESSAGE)) ||
          (capLower === "camera" && (actionType === ActionType.CAPTURE_PHOTO || actionType === ActionType.PREVIEW_ATTACHMENT)) ||
          (capLower === "email" && actionType === ActionType.SEND_EMAIL)
        ) {
          return adapter;
        }
      }
    }

    return null;
  }

  public getAdapterById(adapterId: string): Adapter | null {
    return this.adapters.get(adapterId) ?? null;
  }

  public getAllAdapters(): Adapter[] {
    return Array.from(this.adapters.values());
  }

  public clear(): void {
    this.adapters.clear();
    this.actionMapping.clear();
  }

  private autoMapCapabilities(adapter: Adapter): void {
    for (const cap of adapter.capabilities) {
      const c = cap.toLowerCase();
      if (c === "phone" || c === "call") {
        this.actionMapping.set(ActionType.CALL_CONTACT, adapter.id);
        this.actionMapping.set(ActionType.WAIT_FOR_CALL_ENDED, adapter.id);
      } else if (c === "whatsapp") {
        this.actionMapping.set(ActionType.PREPARE_WHATSAPP_MESSAGE, adapter.id);
        this.actionMapping.set(ActionType.SEND_WHATSAPP_MESSAGE, adapter.id);
      } else if (c === "camera" || c === "photo") {
        this.actionMapping.set(ActionType.CAPTURE_PHOTO, adapter.id);
        this.actionMapping.set(ActionType.PREVIEW_ATTACHMENT, adapter.id);
      } else if (c === "email") {
        this.actionMapping.set(ActionType.REQUEST_EMAIL_APPROVAL, adapter.id);
        this.actionMapping.set(ActionType.SEND_EMAIL, adapter.id);
      } else if (c === "verification" || c === "completion") {
        this.actionMapping.set(ActionType.VERIFY_COMPLETION, adapter.id);
      }
    }
  }
}

export const globalAdapterRegistry = new AdapterRegistry();
