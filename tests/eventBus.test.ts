import { describe, it, expect, beforeEach, vi } from "vitest";
import { EventBus } from "../src/core/eventBus";
import { AppEventType } from "../src/types/event";

describe("EventBus (Layer 1)", () => {
  let bus: EventBus;

  beforeEach(() => {
    bus = new EventBus({ maxLogSize: 5 });
  });

  it("publishes and delivers typed events to registered subscribers", () => {
    const received: string[] = [];

    const unsubscribe = bus.subscribe(AppEventType.CONTACT_SELECTED, (evt) => {
      received.push(evt.payload.contactName);
    });

    bus.publish(AppEventType.CONTACT_SELECTED, {
      contactId: "c_1",
      contactName: "Rahul",
      phoneNumber: "+919876543210",
    });

    expect(received).toEqual(["Rahul"]);
    unsubscribe();
  });

  it("allows multiple independent subscribers for the same event", () => {
    let count1 = 0;
    let count2 = 0;

    bus.subscribe(AppEventType.APPROVAL_GRANTED, () => {
      count1++;
    });
    bus.subscribe(AppEventType.APPROVAL_GRANTED, () => {
      count2++;
    });

    bus.publish(AppEventType.APPROVAL_GRANTED, {
      taskId: "task_1",
      actionType: "SEND_WHATSAPP_MESSAGE",
      summary: "Send greeting",
      timestamp: Date.now(),
    });

    expect(count1).toBe(1);
    expect(count2).toBe(1);
  });

  it("unsubscribes cleanly so subsequent events are not received", () => {
    let callCount = 0;

    const unsub = bus.subscribe(AppEventType.CALL_STARTED, () => {
      callCount++;
    });

    bus.publish(AppEventType.CALL_STARTED, { contactId: "c_1" });
    expect(callCount).toBe(1);

    unsub();
    bus.publish(AppEventType.CALL_STARTED, { contactId: "c_2" });
    expect(callCount).toBe(1);
  });

  it("handles one-time subscriptions with subscribeOnce", () => {
    let callCount = 0;

    bus.subscribeOnce(AppEventType.PHOTO_CAPTURED, () => {
      callCount++;
    });

    bus.publish(AppEventType.PHOTO_CAPTURED, {
      photoId: "p_1",
      sizeBytes: 1024,
    });
    bus.publish(AppEventType.PHOTO_CAPTURED, {
      photoId: "p_2",
      sizeBytes: 2048,
    });

    expect(callCount).toBe(1);
  });

  it("notifies wildcard subscribers of all event types", () => {
    const eventTypes: AppEventType[] = [];

    bus.subscribeAll((evt) => {
      eventTypes.push(evt.type);
    });

    bus.publish(AppEventType.CALL_STARTED, { contactId: "c_1" });
    bus.publish(AppEventType.CALL_ENDED, {
      contactId: "c_1",
      durationSeconds: 45,
      callOutcome: "completed",
    });

    expect(eventTypes).toEqual([
      AppEventType.CALL_STARTED,
      AppEventType.CALL_ENDED,
    ]);
  });

  it("records events in the event log and bounds the log size", () => {
    for (let i = 0; i < 8; i++) {
      bus.publish(AppEventType.CALL_STARTED, { contactId: `c_${i}` });
    }

    const log = bus.getEventLog();
    expect(log.length).toBe(5); // maxLogSize = 5
    expect((log[log.length - 1].payload as { contactId: string }).contactId).toBe("c_7");
  });

  it("filters logged events by event type", () => {
    bus.publish(AppEventType.CALL_STARTED, { contactId: "c_1" });
    bus.publish(AppEventType.APPROVAL_GRANTED, {
      taskId: "t_1",
      actionType: "CALL",
      summary: "Call Doctor",
      timestamp: Date.now(),
    });
    bus.publish(AppEventType.CALL_STARTED, { contactId: "c_2" });

    const callEvents = bus.getEventsByType(AppEventType.CALL_STARTED);
    expect(callEvents.length).toBe(2);
  });

  it("isolates handler errors so remaining handlers and publisher do not crash", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    let secondHandlerRan = false;

    bus.subscribe(AppEventType.CALL_STARTED, () => {
      throw new Error("Deliberate failure in handler");
    });
    bus.subscribe(AppEventType.CALL_STARTED, () => {
      secondHandlerRan = true;
    });

    expect(() => {
      bus.publish(AppEventType.CALL_STARTED, { contactId: "c_safe" });
    }).not.toThrow();

    expect(secondHandlerRan).toBe(true);
    errorSpy.mockRestore();
  });
});
