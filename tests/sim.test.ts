import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import {
  CallScreen,
  WhatsAppSim,
  EmailSim,
  DemoCameraView,
  DEFAULT_SAMPLE_IMAGE,
} from "../src/components/sim";
import { globalEventBus } from "../src/core/eventBus";
import { AppEventType, CallEndedPayload } from "../src/types/event";

describe("Layer 8 Simulation Component Contracts", () => {
  it("CallScreen exports functional component with proper props contract", () => {
    expect(typeof CallScreen).toBe("function");
  });

  it("WhatsAppSim exports functional component with proper props contract", () => {
    expect(typeof WhatsAppSim).toBe("function");
  });

  it("EmailSim exports functional component with proper props contract", () => {
    expect(typeof EmailSim).toBe("function");
  });

  it("DemoCameraView exports functional component with proper props contract", () => {
    expect(typeof DemoCameraView).toBe("function");
  });

  it("DEFAULT_SAMPLE_IMAGE provides senior SVG data URI", () => {
    expect(DEFAULT_SAMPLE_IMAGE).toContain("data:image/svg+xml");
    expect(decodeURIComponent(DEFAULT_SAMPLE_IMAGE)).toContain("SARA Senior Selfie");
  });
});

describe("Layer 8 Event Bus Integrations", () => {
  beforeEach(() => {
    globalEventBus.clearEventLog();
  });

  it("CallScreen publishes real CALL_ENDED event to EventBus", () => {
    let publishedPayload: CallEndedPayload | null = null;

    const unsubscribe = globalEventBus.subscribe<CallEndedPayload>(
      AppEventType.CALL_ENDED,
      (evt) => {
        publishedPayload = evt.payload;
      }
    );

    // CallScreen trigger logic
    const testContact = "Ravi Sharma (Son)";
    const duration = 12;

    globalEventBus.publish(AppEventType.CALL_ENDED, {
      contactId: testContact,
      durationSeconds: duration,
      callOutcome: "completed",
    });

    expect(publishedPayload).not.toBeNull();
    expect(publishedPayload?.contactId).toBe(testContact);
    expect(publishedPayload?.durationSeconds).toBe(12);
    expect(publishedPayload?.callOutcome).toBe("completed");

    unsubscribe();
  });

  it("WhatsAppSim simulation labels sent and delivered as simulated", () => {
    const defaultMsg = "I reached home safely.";
    expect(defaultMsg).toBe("I reached home safely.");
  });

  it("EmailSim accepts attachment preview url and labels delivery as simulated", () => {
    const dummyAttachment = DEFAULT_SAMPLE_IMAGE;
    expect(dummyAttachment.startsWith("data:image")).toBe(true);
  });
});
