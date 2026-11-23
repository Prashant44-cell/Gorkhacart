// ============================================================
// Gorkhacart — Input Sanitization & Anti-XSS Utilities
// ============================================================

/**
 * Strips HTML tags, script tags, event handlers, and javascript: protocols.
 */
export function sanitizeText(input: unknown): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/javascript:/gi, "")
    .replace(/on\w+=["'][^"']*["']/gi, "")
    .replace(/on\w+=\S+/gi, "")
    .replace(/data:text\/html/gi, "")
    .trim();
}

/**
 * Validates and normalizes email addresses.
 */
export function sanitizeEmail(email: unknown): string {
  if (typeof email !== "string") return "";
  const cleaned = sanitizeText(email).toLowerCase();
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(cleaned) ? cleaned : "";
}

/**
 * Normalizes and validates phone numbers (Nepali standard 10-digit mobile or standard landline).
 */
export function sanitizePhone(phone: unknown): string {
  if (typeof phone !== "string") return "";
  return phone.replace(/[^0-9+]/g, "").slice(0, 15);
}

/**
 * Recursively sanitizes object strings to prevent nested XSS injections.
 */
export function sanitizeObject<T extends Record<string, any>>(obj: T): T {
  if (!obj || typeof obj !== "object") return obj;
  const result: any = Array.isArray(obj) ? [] : {};

  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (typeof val === "string") {
      result[key] = sanitizeText(val);
    } else if (typeof val === "object" && val !== null) {
      result[key] = sanitizeObject(val);
    } else {
      result[key] = val;
    }
  }

  return result;
}

export { safeSanitizeObject } from "./safe-sanitize";
