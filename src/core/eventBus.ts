import {
  AppEvent,
  AppEventType,
  AppEventPayloadMap,
} from "../types/event";

export type EventHandler<TType extends AppEventType = AppEventType> = (
  event: AppEvent<TType>
) => void | Promise<void>;

export type WildcardEventHandler = (
  event: AppEvent<AppEventType>
) => void | Promise<void>;

export interface Subscription {
  unsubscribe: () => void;
}

export interface EventBusOptions {
  maxLogSize?: number;
}

export class EventBus {
  private listeners: Map<AppEventType, Set<EventHandler<any>>> = new Map();
  private wildcardListeners: Set<WildcardEventHandler> = new Set();
  private eventLog: AppEvent[] = [];
  private readonly maxLogSize: number;

  constructor(options: EventBusOptions = {}) {
    this.maxLogSize = options.maxLogSize ?? 500;
  }

  /**
   * Subscribe to a specific event type.
   * Returns an unsubscribe callback.
   */
  public subscribe<TType extends AppEventType>(
    type: TType,
    handler: EventHandler<TType>
  ): () => void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }

    const set = this.listeners.get(type)!;
    set.add(handler as EventHandler<any>);

    return () => {
      this.unsubscribe(type, handler);
    };
  }

  /**
   * Subscribe to all events (wildcard).
   */
  public subscribeAll(handler: WildcardEventHandler): () => void {
    this.wildcardListeners.add(handler);
    return () => {
      this.wildcardListeners.delete(handler);
    };
  }

  /**
   * One-time subscription: handler will be invoked at most once, then unsubscribed.
   */
  public subscribeOnce<TType extends AppEventType>(
    type: TType,
    handler: EventHandler<TType>
  ): () => void {
    const wrappedHandler: EventHandler<TType> = (event) => {
      this.unsubscribe(type, wrappedHandler);
      handler(event);
    };

    return this.subscribe(type, wrappedHandler);
  }

  /**
   * Explicitly unsubscribe a previously registered handler.
   */
  public unsubscribe<TType extends AppEventType>(
    type: TType,
    handler: EventHandler<TType>
  ): void {
    const set = this.listeners.get(type);
    if (set) {
      set.delete(handler as EventHandler<any>);
      if (set.size === 0) {
        this.listeners.delete(type);
      }
    }
  }

  /**
   * Publish an event with a typed payload.
   * Logs the event and notifies all registered handlers synchronously/asynchronously.
   */
  public publish<TType extends AppEventType>(
    type: TType,
    payload: AppEventPayloadMap[TType]
  ): AppEvent<TType> {
    const event: AppEvent<TType> = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      type,
      payload,
      timestamp: Date.now(),
    };

    // Append to event log with bounded size
    this.eventLog.push(event as AppEvent<AppEventType>);
    if (this.eventLog.length > this.maxLogSize) {
      this.eventLog.shift();
    }

    // Notify specific listeners
    const specificHandlers = this.listeners.get(type);
    if (specificHandlers) {
      // Create a snapshot to prevent mutation during iteration
      const handlersSnapshot = Array.from(specificHandlers);
      for (const handler of handlersSnapshot) {
        try {
          handler(event);
        } catch (err) {
          // Prevent handler failure from breaking the bus
          console.error(`[EventBus] Error in handler for event ${type}:`, err);
        }
      }
    }

    // Notify wildcard listeners
    const wildcardSnapshot = Array.from(this.wildcardListeners);
    for (const handler of wildcardSnapshot) {
      try {
        handler(event as AppEvent<AppEventType>);
      } catch (err) {
        console.error(`[EventBus] Error in wildcard handler for event ${type}:`, err);
      }
    }

    return event;
  }

  /**
   * Get an immutable snapshot of all logged events.
   */
  public getEventLog(): readonly AppEvent[] {
    return [...this.eventLog];
  }

  /**
   * Get events filtered by type.
   */
  public getEventsByType<TType extends AppEventType>(
    type: TType
  ): AppEvent<TType>[] {
    return this.eventLog.filter(
      (evt): evt is AppEvent<TType> => evt.type === type
    );
  }

  /**
   * Clear the in-memory event log.
   */
  public clearEventLog(): void {
    this.eventLog = [];
  }

  /**
   * Clear all registered listeners and event log.
   */
  public reset(): void {
    this.listeners.clear();
    this.wildcardListeners.clear();
    this.eventLog = [];
  }
}

// Global singleton instance for application runtime
export const globalEventBus = new EventBus();
