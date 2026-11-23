// ============================================================
// Gorkhacart — Inventory Repository
//
// Phase 2 (Hard Lock) of the two-phase locking protocol.
// PostgreSQL is the source of truth for all inventory state.
// Uses SELECT FOR UPDATE SKIP LOCKED for non-blocking row locks.
// ============================================================

import prisma from "../../shared/db/client";
import { LockStatus } from "@gorkhakart/shared";

// ============================================================
// RESERVE STOCK — Hard lock via PostgreSQL row-level lock
// ============================================================

export interface ReserveResult {
  success: boolean;
  lockId?: string;
  availableAfter?: number;
  error?: string;
}

/**
 * Phase 2: Acquire a hard lock on inventory in PostgreSQL.
 * Uses FOR UPDATE SKIP LOCKED to avoid blocking other carts.
 *
 * This should be called AFTER the Redis soft lock is acquired
 * and BEFORE initiating Stripe payment.
 */
export async function reserveStock(
  sku: string,
  quantity: number,
  cartId: string
): Promise<ReserveResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      // Attempt to lock the inventory row (non-blocking)
      // SKIP LOCKED means if another transaction holds this row, we skip it
      // rather than waiting — returns empty result set instead of deadlocking
      const rows = await tx.$queryRaw<
        Array<{
          id: string;
          available_quantity: number;
          reserved_quantity: number;
        }>
      >`
        SELECT id, available_quantity, reserved_quantity
        FROM inventory
        WHERE sku = ${sku}
        FOR UPDATE SKIP LOCKED
      `;

      if (rows.length === 0) {
        return {
          success: false,
          error: "INVENTORY_LOCKED_OR_NOT_FOUND",
        };
      }

      const inventory = rows[0];

      if (inventory.available_quantity < quantity) {
        return {
          success: false,
          availableAfter: inventory.available_quantity,
          error: "INSUFFICIENT_STOCK",
        };
      }

      // Decrement available, increment reserved
      await tx.$executeRaw`
        UPDATE inventory
        SET available_quantity = available_quantity - ${quantity},
            reserved_quantity = reserved_quantity + ${quantity},
            updated_at = NOW()
        WHERE sku = ${sku}
          AND available_quantity >= ${quantity}
      `;

      // Record the hard lock
      const lock = await tx.inventoryLock.create({
        data: {
          sku,
          quantity,
          cartId,
          status: LockStatus.HARD_LOCKED,
          product: { connect: { sku } },
          expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 min hard lock TTL
        },
      });

      return {
        success: true,
        lockId: lock.id,
        availableAfter: inventory.available_quantity - quantity,
      };
    });
  } catch (err) {
    console.error("[InventoryRepo] reserveStock failed:", err);
    return {
      success: false,
      error: "TRANSACTION_FAILED",
    };
  }
}

// ============================================================
// RELEASE STOCK — Undo a hard lock
// ============================================================

/**
 * Release a hard lock, restoring available inventory.
 * Used when payment fails or user cancels checkout.
 */
export async function releaseStock(
  sku: string,
  quantity: number,
  cartId: string
): Promise<boolean> {
  try {
    return await prisma.$transaction(async (tx) => {
      // Find the active hard lock for this cart + SKU
      const lock = await tx.inventoryLock.findFirst({
        where: {
          sku,
          cartId,
          status: LockStatus.HARD_LOCKED,
        },
      });

      if (!lock) {
        console.warn(
          `[InventoryRepo] No hard lock found for SKU=${sku}, cart=${cartId}`
        );
        return false;
      }

      // Restore inventory
      await tx.$executeRaw`
        UPDATE inventory
        SET available_quantity = available_quantity + ${quantity},
            reserved_quantity = GREATEST(reserved_quantity - ${quantity}, 0),
            updated_at = NOW()
        WHERE sku = ${sku}
      `;

      // Mark lock as released
      await tx.inventoryLock.update({
        where: { id: lock.id },
        data: { status: LockStatus.RELEASED },
      });

      return true;
    });
  } catch (err) {
    console.error("[InventoryRepo] releaseStock failed:", err);
    return false;
  }
}

// ============================================================
// CONFIRM SALE — Convert reserved → sold (permanent)
// ============================================================

/**
 * Confirm a sale after payment succeeds.
 * Decrements reserved_quantity (stock is permanently sold).
 */
export async function confirmSale(
  sku: string,
  quantity: number,
  cartId: string
): Promise<boolean> {
  try {
    return await prisma.$transaction(async (tx) => {
      // Find the hard lock
      const lock = await tx.inventoryLock.findFirst({
        where: {
          sku,
          cartId,
          status: LockStatus.HARD_LOCKED,
        },
      });

      if (!lock) {
        console.warn(
          `[InventoryRepo] No hard lock to confirm for SKU=${sku}, cart=${cartId}`
        );
        return false;
      }

      // Decrement reserved (stock is sold, not going back)
      await tx.$executeRaw`
        UPDATE inventory
        SET reserved_quantity = GREATEST(reserved_quantity - ${quantity}, 0),
            total_quantity = total_quantity - ${quantity},
            updated_at = NOW()
        WHERE sku = ${sku}
      `;

      // Mark lock as confirmed
      await tx.inventoryLock.update({
        where: { id: lock.id },
        data: { status: LockStatus.CONFIRMED },
      });

      return true;
    });
  } catch (err) {
    console.error("[InventoryRepo] confirmSale failed:", err);
    return false;
  }
}

// ============================================================
// AVAILABILITY — Source of truth query
// ============================================================

export interface InventoryStatus {
  sku: string;
  totalQuantity: number;
  availableQuantity: number;
  reservedQuantity: number;
  isInStock: boolean;
}

/**
 * Get the definitive inventory status from PostgreSQL.
 */
export async function getAvailableCount(
  sku: string
): Promise<InventoryStatus | null> {
  const inventory = await prisma.inventory.findUnique({
    where: { sku },
  });

  if (!inventory) return null;

  return {
    sku: inventory.sku,
    totalQuantity: inventory.totalQuantity,
    availableQuantity: inventory.availableQuantity,
    reservedQuantity: inventory.reservedQuantity,
    isInStock: inventory.availableQuantity > 0,
  };
}

/**
 * Get all inventory records (for reconciliation).
 */
export async function getAllInventoryCounts(): Promise<
  Map<string, number>
> {
  const records = await prisma.inventory.findMany({
    select: { sku: true, availableQuantity: true },
  });

  const counts = new Map<string, number>();
  for (const record of records) {
    counts.set(record.sku, record.availableQuantity);
  }
  return counts;
}

// ============================================================
// EXPIRED LOCKS — Find and release stale locks
// ============================================================

export interface ExpiredLock {
  id: string;
  sku: string;
  quantity: number;
  cartId: string;
  status: string;
}

/**
 * Find all inventory locks that have expired (past their expiresAt).
 * Used by the lock-expiry worker.
 */
export async function findExpiredLocks(): Promise<ExpiredLock[]> {
  const locks = await prisma.inventoryLock.findMany({
    where: {
      status: {
        in: [LockStatus.SOFT_LOCKED, LockStatus.HARD_LOCKED],
      },
      expiresAt: {
        lt: new Date(),
      },
    },
    select: {
      id: true,
      sku: true,
      quantity: true,
      cartId: true,
      status: true,
    },
  });

  return locks;
}

/**
 * Release an expired lock and restore inventory.
 * Called by the lock-expiry worker for each expired lock.
 */
export async function releaseExpiredLock(
  lock: ExpiredLock
): Promise<boolean> {
  try {
    return await prisma.$transaction(async (tx) => {
      // Only release if still in a locked state (idempotency)
      const currentLock = await tx.inventoryLock.findUnique({
        where: { id: lock.id },
      });

      if (
        !currentLock ||
        (currentLock.status !== LockStatus.SOFT_LOCKED &&
          currentLock.status !== LockStatus.HARD_LOCKED)
      ) {
        return false; // Already released or confirmed
      }

      // Restore inventory if it was a hard lock
      if (currentLock.status === LockStatus.HARD_LOCKED) {
        await tx.$executeRaw`
          UPDATE inventory
          SET available_quantity = available_quantity + ${lock.quantity},
              reserved_quantity = GREATEST(reserved_quantity - ${lock.quantity}, 0),
              updated_at = NOW()
          WHERE sku = ${lock.sku}
        `;
      }

      // Mark as expired
      await tx.inventoryLock.update({
        where: { id: lock.id },
        data: { status: LockStatus.EXPIRED },
      });

      return true;
    });
  } catch (err) {
    console.error(
      `[InventoryRepo] releaseExpiredLock failed for lock ${lock.id}:`,
      err
    );
    return false;
  }
}
