// ============================================================
// Gorkhacart — Inventory Service
//
// Orchestration layer for the two-phase inventory locking protocol.
// Coordinates between Redis (Phase 1) and PostgreSQL (Phase 2).
// ============================================================

import * as redisLock from "../../shared/redis/inventory-lock";
import * as inventoryRepo from "./inventory.repository";
import { LockStatus } from "@gorkhakart/shared";
import prisma from "../../shared/db/client";

// ============================================================
// Config
// ============================================================

const LOCK_TTL_SECONDS = parseInt(
  process.env.LOCK_TTL_SECONDS || "900",
  10
); // 15 minutes

// ============================================================
// ADD TO CART — Phase 1: Redis Soft Lock
// ============================================================

export interface AddToCartResult {
  success: boolean;
  availableCount: number;
  lockStatus: string;
  error?: string;
}

/**
 * Called when a user adds an item to their cart.
 * Acquires a soft lock in Redis and records it in PostgreSQL.
 *
 * Flow:
 * 1. Check Redis for available count
 * 2. Atomic DECR + lock key creation in Redis (Lua script)
 * 3. Record soft lock in PostgreSQL (audit trail)
 */
export async function addToCart(
  sku: string,
  quantity: number,
  cartId: string
): Promise<AddToCartResult> {
  // Step 1: Ensure Redis has the count (initialize from PG if needed)
  let redisCount = await redisLock.getAvailableCount(sku);

  if (redisCount === null) {
    // First time — seed Redis from PostgreSQL
    const pgStatus = await inventoryRepo.getAvailableCount(sku);
    if (!pgStatus) {
      return {
        success: false,
        availableCount: 0,
        lockStatus: "not_found",
        error: "PRODUCT_NOT_FOUND",
      };
    }
    await redisLock.setAvailableCount(sku, pgStatus.availableQuantity);
    redisCount = pgStatus.availableQuantity;
  }

  // Step 2: Acquire soft lock in Redis (atomic via Lua)
  const lockResult = await redisLock.softLock(
    sku,
    quantity,
    cartId,
    LOCK_TTL_SECONDS
  );

  if (!lockResult.success) {
    return {
      success: false,
      availableCount: lockResult.availableAfterLock,
      lockStatus: "failed",
      error: lockResult.error,
    };
  }

  // Step 3: Record soft lock in PostgreSQL (non-blocking, for audit)
  try {
    await prisma.inventoryLock.create({
      data: {
        sku,
        quantity,
        cartId,
        status: LockStatus.SOFT_LOCKED,
        product: { connect: { sku } },
        expiresAt: new Date(Date.now() + LOCK_TTL_SECONDS * 1000),
      },
    });
  } catch (err) {
    // If PG write fails, the Redis lock is still valid
    // The reconciler will eventually clean up any inconsistency
    console.error(
      "[InventoryService] Failed to record soft lock in PG:",
      err
    );
  }

  return {
    success: true,
    availableCount: lockResult.availableAfterLock,
    lockStatus: LockStatus.SOFT_LOCKED,
  };
}

// ============================================================
// REMOVE FROM CART — Release Soft Lock
// ============================================================

/**
 * Called when a user removes an item from their cart.
 * Releases the soft lock in Redis and marks it released in PostgreSQL.
 */
export async function removeFromCart(
  sku: string,
  quantity: number,
  cartId: string
): Promise<boolean> {
  // Release in Redis
  const released = await redisLock.softUnlock(sku, quantity, cartId);

  // Mark released in PostgreSQL
  try {
    await prisma.inventoryLock.updateMany({
      where: {
        sku,
        cartId,
        status: LockStatus.SOFT_LOCKED,
      },
      data: {
        status: LockStatus.RELEASED,
      },
    });
  } catch (err) {
    console.error("[InventoryService] Failed to release lock in PG:", err);
  }

  return released;
}

// ============================================================
// INITIATE CHECKOUT — Phase 2: Hard Lock (PostgreSQL)
// ============================================================

export interface CheckoutLockResult {
  success: boolean;
  lockId?: string;
  error?: string;
}

/**
 * Called at checkout initiation (before Stripe payment).
 * Upgrades the soft lock to a hard lock in PostgreSQL.
 *
 * Flow:
 * 1. Verify soft lock still exists in Redis
 * 2. Acquire hard lock via PostgreSQL FOR UPDATE SKIP LOCKED
 * 3. If successful, the inventory is now "guaranteed reserved"
 */
export async function initiateCheckout(
  sku: string,
  quantity: number,
  cartId: string
): Promise<CheckoutLockResult> {
  // Step 1: Verify soft lock is still active
  const hasLock = await redisLock.hasActiveLock(sku, cartId);
  if (!hasLock) {
    // Soft lock expired — the cart reservation timed out
    return {
      success: false,
      error: "SOFT_LOCK_EXPIRED",
    };
  }

  // Step 2: Upgrade to hard lock in PostgreSQL
  const result = await inventoryRepo.reserveStock(sku, quantity, cartId);

  if (!result.success) {
    return {
      success: false,
      error: result.error,
    };
  }

  // Step 3: Mark the soft lock as upgraded in PG
  try {
    await prisma.inventoryLock.updateMany({
      where: {
        sku,
        cartId,
        status: LockStatus.SOFT_LOCKED,
      },
      data: {
        status: LockStatus.HARD_LOCKED,
      },
    });
  } catch (err) {
    console.error("[InventoryService] Failed to upgrade lock status:", err);
  }

  return {
    success: true,
    lockId: result.lockId,
  };
}

// ============================================================
// CONFIRM PAYMENT — Finalize sale
// ============================================================

/**
 * Called when payment succeeds (Stripe webhook).
 * Converts reserved inventory to sold.
 */
export async function confirmPayment(
  sku: string,
  quantity: number,
  cartId: string
): Promise<boolean> {
  // Confirm sale in PostgreSQL
  const confirmed = await inventoryRepo.confirmSale(sku, quantity, cartId);

  if (confirmed) {
    // Release the Redis soft lock (no longer needed)
    await redisLock.softUnlock(sku, quantity, cartId);

    // Update Redis count to reflect the sale
    const pgStatus = await inventoryRepo.getAvailableCount(sku);
    if (pgStatus) {
      await redisLock.setAvailableCount(sku, pgStatus.availableQuantity);
    }
  }

  return confirmed;
}

// ============================================================
// PAYMENT FAILED — Release hard lock
// ============================================================

/**
 * Called when payment fails.
 * Releases the hard lock and restores inventory.
 */
export async function handlePaymentFailure(
  sku: string,
  quantity: number,
  cartId: string
): Promise<boolean> {
  // Release hard lock in PostgreSQL
  const released = await inventoryRepo.releaseStock(sku, quantity, cartId);

  if (released) {
    // Also release soft lock in Redis
    await redisLock.softUnlock(sku, quantity, cartId);
  }

  return released;
}

// ============================================================
// GET AVAILABILITY — Read-through cache
// ============================================================

/**
 * Get inventory availability with Redis read-through caching.
 * Falls back to PostgreSQL if Redis is empty/down.
 */
export async function getAvailability(sku: string) {
  // Try Redis first (fast path)
  const redisCount = await redisLock.getAvailableCount(sku);

  if (redisCount !== null) {
    return {
      sku,
      availableQuantity: redisCount,
      isInStock: redisCount > 0,
      source: "cache" as const,
    };
  }

  // Fall back to PostgreSQL (slow path)
  const pgStatus = await inventoryRepo.getAvailableCount(sku);

  if (!pgStatus) {
    return null;
  }

  // Seed Redis for next time
  await redisLock.setAvailableCount(sku, pgStatus.availableQuantity);

  return {
    ...pgStatus,
    source: "database" as const,
  };
}
