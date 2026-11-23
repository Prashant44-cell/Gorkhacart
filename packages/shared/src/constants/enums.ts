// ============================================================
// Gorkhacart — Inventory Lock Status Enum
// ============================================================

export enum LockStatus {
  /** Soft lock held in Redis with TTL — cart browsing phase */
  SOFT_LOCKED = "soft_locked",
  /** Hard lock held in PostgreSQL — payment in progress */
  HARD_LOCKED = "hard_locked",
  /** Sale confirmed — inventory permanently decremented */
  CONFIRMED = "confirmed",
  /** Lock expired and was released by the expiry daemon */
  EXPIRED = "expired",
  /** Lock manually released by the user (removed from cart) */
  RELEASED = "released",
}

// ============================================================
// Gorkhacart — Order Status Enum
// ============================================================

export enum OrderStatus {
  PENDING_PAYMENT = "pending_payment",
  PAYMENT_PROCESSING = "payment_processing",
  PAYMENT_FAILED = "payment_failed",
  CONFIRMED = "confirmed",
  PROCESSING = "processing",
  SHIPPED = "shipped",
  DELIVERED = "delivered",
  CANCELLED = "cancelled",
  REFUNDED = "refunded",
  RETURN_REQUESTED = "return_requested",
  RETURNED = "returned",
}

// ============================================================
// Gorkhacart — Spec Data Types
// ============================================================

export enum SpecDataType {
  INT = "int",
  FLOAT = "float",
  STRING = "string",
  BOOLEAN = "boolean",
  ENUM = "enum",
}

export enum SpecSource {
  MANUFACTURER = "manufacturer",
  MANUAL_ENTRY = "manual_entry",
  SCRAPED = "scraped",
}
