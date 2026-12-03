import { randomUUID } from "node:crypto";
import type { ProductEventType } from "@gorkhakart/shared";
import { sanitizeText } from "@/lib/sanitize";
import { readAtomicJsonArray, writeAtomicJsonArray } from "./storage";

const EVENTS_FILE = "product_events.json";

export interface StoredProductEvent {
  id: string;
  productId: string;
  variantId?: string | null;
  customerId?: string | null;
  sessionId: string;
  eventType: ProductEventType;
  campaignCode?: string | null;
  metadataJson: Record<string, string | number | boolean>;
  createdAt: string;
}

export const ALLOWED_PRODUCT_EVENT_TYPES = new Set<ProductEventType>([
  "product_view",
  "variant_selected",
  "offer_viewed",
  "delivery_quote_requested",
  "add_to_cart",
  "wishlist_added",
  "checkout_started",
  "payment_started",
  "order_created",
  "order_delivered",
  "review_submitted",
]);

// Strip any accidental PII keys from event metadata
const BLOCKED_METADATA_KEYS = new Set(["email", "phone", "address", "password", "token", "fullName", "name"]);

export function sanitizeEventMetadata(
  raw: unknown
): Record<string, string | number | boolean> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = sanitizeText(k).slice(0, 64);
    if (!key || BLOCKED_METADATA_KEYS.has(key.toLowerCase())) continue;
    if (typeof v === "string") {
      clean[key] = sanitizeText(v).slice(0, 200);
    } else if (typeof v === "number" && Number.isFinite(v)) {
      clean[key] = v;
    } else if (typeof v === "boolean") {
      clean[key] = v;
    }
  }
  return clean;
}

export function trackProductEvent(input: {
  productId: string;
  variantId?: string | null;
  customerId?: string | null;
  sessionId: string;
  eventType: ProductEventType;
  campaignCode?: string | null;
  metadata?: unknown;
}): StoredProductEvent | null {
  if (!input.productId || !ALLOWED_PRODUCT_EVENT_TYPES.has(input.eventType)) {
    return null;
  }

  const event: StoredProductEvent = {
    id: `evt-${randomUUID().slice(0, 10)}`,
    productId: sanitizeText(input.productId),
    variantId: input.variantId ? sanitizeText(input.variantId) : null,
    customerId: input.customerId ? sanitizeText(input.customerId) : null,
    sessionId: sanitizeText(input.sessionId).slice(0, 80) || "anon-session",
    eventType: input.eventType,
    campaignCode: input.campaignCode ? sanitizeText(input.campaignCode).slice(0, 64) : null,
    metadataJson: sanitizeEventMetadata(input.metadata),
    createdAt: new Date().toISOString(),
  };

  try {
    const list = readAtomicJsonArray<StoredProductEvent>(EVENTS_FILE);
    writeAtomicJsonArray(EVENTS_FILE, [event, ...list].slice(0, 5000));
  } catch {
    // Telemetry is non-fatal
  }

  return event;
}

export function getProductEventEngagementMap(): Map<string, { views: number; adds: number; orders: number }> {
  const stats = new Map<string, { views: number; adds: number; orders: number }>();
  try {
    const events = readAtomicJsonArray<StoredProductEvent>(EVENTS_FILE);
    for (const ev of events) {
      const entry = stats.get(ev.productId) || { views: 0, adds: 0, orders: 0 };
      if (ev.eventType === "product_view") entry.views += 1;
      if (ev.eventType === "add_to_cart") entry.adds += 1;
      if (ev.eventType === "order_created" || ev.eventType === "order_delivered") entry.orders += 1;
      stats.set(ev.productId, entry);
    }
  } catch {
    return stats;
  }
  return stats;
}
