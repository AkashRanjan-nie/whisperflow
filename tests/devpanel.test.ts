import { describe, it, expect } from "vitest";
import {
  maskPhoneNumber,
  maskEmail,
  maskName,
  maskSensitiveObject,
} from "../src/devpanel/masking";
import { DevPanel } from "../src/devpanel/DevPanel";

describe("Layer 10 PII Privacy Masking", () => {
  it("masks phone numbers preserving only prefix and suffix digits", () => {
    expect(maskPhoneNumber("+91 98765 43210")).toBe("+91******10");
    expect(maskPhoneNumber("9876543210")).toBe("987******10");
    expect(maskPhoneNumber("123")).toBe("****");
  });

  it("masks email addresses protecting user identity", () => {
    expect(maskEmail("surbhi@example.com")).toBe("s***i@example.com");
    expect(maskEmail("ravi.sharma.delhi@example.com")).toBe("r***i@example.com");
    expect(maskEmail("ab@example.com")).toBe("*@example.com");
  });

  it("masks contact personal names", () => {
    expect(maskName("Ravi Sharma")).toBe("R*** S*****");
    expect(maskName("Surbhi")).toBe("S*****");
  });

  it("deep masks complex nested task parameters and results", () => {
    const unmasked = {
      actionType: "SEND_WHATSAPP_MESSAGE",
      recipientName: "Ravi Sharma",
      phone: "+91 98765 43210",
      email: "ravi.sharma@example.com",
      message: "Reached safely",
      nested: {
        contactPhone: "9811122233",
        contactEmail: "doctor@example.com",
      },
    };

    const masked = maskSensitiveObject(unmasked);

    expect(masked.recipientName).toBe("R*** S*****");
    expect(masked.phone).toBe("+91******10");
    expect(masked.email).toBe("r***a@example.com");
    expect(masked.message).toBe("Reached safely");
    expect(masked.nested.contactPhone).toBe("981******33");
    expect(masked.nested.contactEmail).toBe("d***r@example.com");
  });
});

describe("Layer 10 DevPanel Component Contract", () => {
  it("DevPanel exports a functional component", () => {
    expect(typeof DevPanel).toBe("function");
  });
});
