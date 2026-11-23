// ============================================================
// Gorkhacart — Hardened Object Sanitization (ADV-SEC-04 & ADV-HAR-05)
// ============================================================

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * ADV-SEC-04 & ADV-HAR-05: Recursively sanitizes objects to defend against prototype pollution (CWE-1321)
 * while strictly preserving critical application and financial data:
 * - BigInt (monetary amounts in Paisa/cents e.g. 5000000n)
 * - Explicit null values (unassigned DB columns, optional fields)
 * - Date instances (createdAt, deliveredAt timestamps)
 * - Buffer instances (cryptographic signatures, hashes)
 *
 * Prunes branches exceeding maxDepth to prevent recursion stack overflow DoS.
 */
export function safeSanitizeObject<T>(obj: T, maxDepth = 6, currentDepth = 0): T {
  // 1. Strict depth boundary: drop exceeding depths to prevent recursion DoS
  if (currentDepth > maxDepth) return undefined as unknown as T;

  // 2. Base primitive and instance preservation checks
  if (obj === null || obj === undefined) return obj;

  // ADV-HAR-05: Explicit bypass for Date instances and Node.js Buffer instances
  if (obj instanceof Date || (typeof Buffer !== "undefined" && Buffer.isBuffer(obj))) {
    return obj;
  }

  if (typeof obj !== "object") {
    if (typeof obj === "string") return (obj as string).trim() as unknown as T;
    // Explicitly preserve BigInt monetary cents, numbers, booleans, and symbols
    if (typeof obj === "bigint" || typeof obj === "number" || typeof obj === "boolean") {
      return obj;
    }
    return obj;
  }

  // 3. Array handling: sanitize items and prune undefined drops
  if (Array.isArray(obj)) {
    return obj
      .map((item) => safeSanitizeObject(item, maxDepth, currentDepth + 1))
      .filter((v) => v !== undefined) as unknown as T;
  }

  // 4. Object handling with null-prototype dictionary to prevent prototype pollution
  const cleanResult = Object.create(null);

  for (const [key, value] of Object.entries(obj)) {
    // Intercept prototype pollution vectors and unbounded keys
    if (FORBIDDEN_KEYS.has(key) || typeof key !== "string" || key.length > 64) {
      continue;
    }

    if (value === null) {
      // Preserve explicit database and API null values
      cleanResult[key] = null;
    } else if (value instanceof Date || (typeof Buffer !== "undefined" && Buffer.isBuffer(value))) {
      // ADV-HAR-05: PRESERVE Date & Buffer instances without stripping or converting to empty objects
      cleanResult[key] = value;
    } else if (typeof value === "string") {
      cleanResult[key] = value.trim();
    } else if (typeof value === "bigint" || typeof value === "number" || typeof value === "boolean") {
      // PRESERVE BigInt: Critical for Gorkhacart monetary cents (e.g. codAmountCents: 5000000n)
      cleanResult[key] = value;
    } else if (typeof value === "object") {
      const sanitized = safeSanitizeObject(value, maxDepth, currentDepth + 1);
      if (sanitized !== undefined) {
        cleanResult[key] = sanitized;
      }
    }
  }

  return cleanResult as T;
}
