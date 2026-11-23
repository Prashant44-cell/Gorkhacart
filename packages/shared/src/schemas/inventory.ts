import { z } from "zod";

// ============================================================
// Inventory Reserve Request
// ============================================================

export const ReserveStockSchema = z.object({
  sku: z
    .string()
    .min(1, "SKU is required")
    .max(100, "SKU must be under 100 characters"),
  quantity: z
    .number()
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(10, "Cannot reserve more than 10 units at once"),
  cartId: z
    .string()
    .uuid("Cart ID must be a valid UUID"),
});

export type ReserveStockInput = z.infer<typeof ReserveStockSchema>;

// ============================================================
// Inventory Release Request
// ============================================================

export const ReleaseStockSchema = z.object({
  sku: z
    .string()
    .min(1, "SKU is required"),
  quantity: z
    .number()
    .int()
    .min(1, "Quantity must be at least 1"),
  cartId: z
    .string()
    .uuid("Cart ID must be a valid UUID"),
});

export type ReleaseStockInput = z.infer<typeof ReleaseStockSchema>;

// ============================================================
// Inventory Availability Response
// ============================================================

export const InventoryAvailabilitySchema = z.object({
  sku: z.string(),
  availableQuantity: z.number().int().min(0),
  reservedQuantity: z.number().int().min(0),
  totalQuantity: z.number().int().min(0),
  isInStock: z.boolean(),
});

export type InventoryAvailability = z.infer<typeof InventoryAvailabilitySchema>;

// ============================================================
// Lock Info (for admin/debugging)
// ============================================================

export const InventoryLockInfoSchema = z.object({
  id: z.string().uuid(),
  sku: z.string(),
  quantity: z.number().int(),
  cartId: z.string().uuid(),
  status: z.enum(["soft_locked", "hard_locked", "confirmed", "expired", "released"]),
  lockedAt: z.string().datetime(),
  expiresAt: z.string().datetime().nullable(),
});

export type InventoryLockInfo = z.infer<typeof InventoryLockInfoSchema>;
