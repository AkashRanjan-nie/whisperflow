/**
 * Masks personal identifiable information (PII) like phone numbers,
 * email addresses, and contact names to protect senior privacy in dev logs.
 */
export function maskPhoneNumber(phone?: string): string {
  if (!phone) return "";
  const cleaned = phone.trim();
  if (cleaned.length <= 4) return "****";
  // Keep first 3 digits and last 2 digits, mask middle
  const prefix = cleaned.slice(0, 3);
  const suffix = cleaned.slice(-2);
  return `${prefix}******${suffix}`;
}

export function maskEmail(email?: string): string {
  if (!email || !email.includes("@")) return "";
  const [user, domain] = email.split("@");
  if (user.length <= 2) {
    return `*@${domain}`;
  }
  const maskedUser = `${user[0]}***${user[user.length - 1]}`;
  return `${maskedUser}@${domain}`;
}

export function maskName(name?: string): string {
  if (!name) return "";
  const parts = name.trim().split(/\s+/);
  return parts
    .map((p) => (p.length > 1 ? `${p[0]}${"*".repeat(p.length - 1)}` : p))
    .join(" ");
}

/**
 * Deep masks an object or JSON string containing PII keys.
 */
export function maskSensitiveObject<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;

  if (typeof obj === "string") {
    // If it looks like email
    if (obj.includes("@") && obj.includes(".")) {
      return maskEmail(obj) as unknown as T;
    }
    // If it looks like Indian phone number
    if (/^(?:\+91|0)?[6-9]\d{9}$/.test(obj.replace(/[\s-]/g, ""))) {
      return maskPhoneNumber(obj) as unknown as T;
    }
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => maskSensitiveObject(item)) as unknown as T;
  }

  if (typeof obj === "object") {
    const masked: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
      const lowerKey = key.toLowerCase();
      if (lowerKey.includes("phone") || lowerKey.includes("mobile")) {
        masked[key] = typeof val === "string" ? maskPhoneNumber(val) : val;
      } else if (lowerKey.includes("email")) {
        masked[key] = typeof val === "string" ? maskEmail(val) : val;
      } else if (lowerKey.includes("name") && !lowerKey.includes("action") && !lowerKey.includes("filename")) {
        masked[key] = typeof val === "string" ? maskName(val) : val;
      } else {
        masked[key] = maskSensitiveObject(val);
      }
    }
    return masked as T;
  }

  return obj;
}
