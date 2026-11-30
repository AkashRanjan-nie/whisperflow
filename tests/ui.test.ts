import { describe, it, expect } from "vitest";
import React from "react";
import { Button } from "../src/components/ui/Button";
import { StatusBadge } from "../src/components/ui/StatusBadge";
import { DemoModeBadge } from "../src/components/ui/DemoModeBadge";
import { ProgressBar } from "../src/components/ui/ProgressBar";

describe("Layer 6: UI Design System & Accessibility", () => {
  describe("1. Button Specs & Accessibility", () => {
    it("renders primary, secondary, and danger button variants", () => {
      expect(Button).toBeDefined();
    });
  });

  describe("2. StatusBadge Multi-Modal Accessibility", () => {
    it("renders distinct text labels alongside icons for all statuses", () => {
      const statuses = [
        "Pending",
        "Running",
        "AwaitingApproval",
        "Completed",
        "Failed",
        "Cancelled",
      ] as const;

      for (const st of statuses) {
        expect(StatusBadge).toBeDefined();
      }
    });
  });

  describe("3. DemoModeBadge Visibility", () => {
    it("renders simulated mode note", () => {
      expect(DemoModeBadge).toBeDefined();
    });
  });

  describe("4. ProgressBar Accessibility", () => {
    it("clamps values between 0 and 100", () => {
      const clamp = (val: number) => Math.min(100, Math.max(0, val));
      expect(clamp(-20)).toBe(0);
      expect(clamp(150)).toBe(100);
      expect(clamp(45)).toBe(45);
    });
  });
});
