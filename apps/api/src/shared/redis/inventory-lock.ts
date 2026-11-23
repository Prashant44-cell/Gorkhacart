// ============================================================
// Gorkhacart — Redis Inventory Lock Utilities
//
// Phase 1 (Soft Lock) of the two-phase inventory locking protocol.
// Redis maintains fast, eventually-consistent inventory counts.
// PostgreSQL remains the source of truth.
// ============================================================

import redis from "./client";

/** Redis key for available inventory count */
const inventoryCountKey = (sku: string) => `inv:count:${sku}`;

/** Redis key for a specific cart's soft lock on a SKU */
const softLockKey = (sku: string, cartId: string) => `inv:lock:${sku}:${cartId}`;

/** Redis key for tracking all active locks for a SKU */
const skuLocksSetKey = (sku: string) => `inv:locks:${sku}`;

// ============================================================
// SOFT LOCK — Decrement Redis count, set TTL lock key
// ============================================================

export interface SoftLockResult {
  success: boolean;
  availableAfterLock: number;
  error?: string;
}

/**
 * Attempt to soft-lock inventory in Redis.
 * Uses a Lua script for atomicity (DECR + key SET in one round trip).
 *
 * @param sku - Product SKU
 * @param quantity - Quantity to reserve
 * @param cartId - Cart UUID requesting the lock
 * @param ttlSeconds - Lock TTL (default 900 = 15 minutes)
 */
export async function softLock(
  sku: string,
  quantity: number,
  cartId: string,
  ttlSeconds: number = 900
): Promise<SoftLockResult> {
  const countKey = inventoryCountKey(sku);
  const lockKey = softLockKey(sku, cartId);
  const locksSet = skuLocksSetKey(sku);

  // Lua script: atomic check-and-decrement + lock creation
  // Returns: [success (0/1), remaining_count]
  const luaScript = `
    local countKey = KEYS[1]
    local lockKey = KEYS[2]
    local locksSet = KEYS[3]
    local quantity = tonumber(ARGV[1])
    local ttl = tonumber(ARGV[2])
    local cartId = ARGV[3]
    local timestamp = ARGV[4]

    -- Check if this cart already has a lock on this SKU
    local existingLock = redis.call('GET', lockKey)
    if existingLock then
      return {0, redis.call('GET', countKey) or 0, 'ALREADY_LOCKED'}
    end

    -- Check available count
    local available = tonumber(redis.call('GET', countKey) or 0)
    if available < quantity then
      return {0, available, 'INSUFFICIENT_STOCK'}
    end

    -- Atomic decrement + lock creation
    local newCount = redis.call('DECRBY', countKey, quantity)
    redis.call('SET', lockKey, quantity .. ':' .. timestamp, 'EX', ttl)
    redis.call('SADD', locksSet, cartId)

    return {1, newCount, 'OK'}
  `;

  try {
    const result = (await redis.eval(
      luaScript,
      3,
      countKey,
      lockKey,
      locksSet,
      quantity.toString(),
      ttlSeconds.toString(),
      cartId,
      Date.now().toString()
    )) as [number, number, string];

    return {
      success: result[0] === 1,
      availableAfterLock: Number(result[1]),
      error: result[0] === 0 ? String(result[2]) : undefined,
    };
  } catch (err) {
    console.error("[InventoryLock] softLock failed:", err);
    return {
      success: false,
      availableAfterLock: -1,
      error: "REDIS_ERROR",
    };
  }
}

// ============================================================
// SOFT UNLOCK — Release a soft lock and restore count
// ============================================================

/**
 * Release a soft lock and increment the available count.
 * Used when a user removes an item from cart or when the lock expires.
 */
export async function softUnlock(
  sku: string,
  quantity: number,
  cartId: string
): Promise<boolean> {
  const countKey = inventoryCountKey(sku);
  const lockKey = softLockKey(sku, cartId);
  const locksSet = skuLocksSetKey(sku);

  // Lua script: only unlock if the lock actually exists (idempotent)
  const luaScript = `
    local countKey = KEYS[1]
    local lockKey = KEYS[2]
    local locksSet = KEYS[3]
    local quantity = tonumber(ARGV[1])
    local cartId = ARGV[2]

    -- Only restore if lock exists (idempotency)
    local lockExists = redis.call('EXISTS', lockKey)
    if lockExists == 0 then
      return 0
    end

    redis.call('INCRBY', countKey, quantity)
    redis.call('DEL', lockKey)
    redis.call('SREM', locksSet, cartId)

    return 1
  `;

  try {
    const result = await redis.eval(
      luaScript,
      3,
      countKey,
      lockKey,
      locksSet,
      quantity.toString(),
      cartId
    );
    return result === 1;
  } catch (err) {
    console.error("[InventoryLock] softUnlock failed:", err);
    return false;
  }
}

// ============================================================
// INVENTORY COUNT — Read / Write
// ============================================================

/**
 * Get the current available count from Redis.
 * Returns null if the key doesn't exist (needs initialization from PG).
 */
export async function getAvailableCount(sku: string): Promise<number | null> {
  try {
    const count = await redis.get(inventoryCountKey(sku));
    return count !== null ? parseInt(count, 10) : null;
  } catch (err) {
    console.error("[InventoryLock] getAvailableCount failed:", err);
    return null;
  }
}

/**
 * Set the available count in Redis (used during reconciliation).
 */
export async function setAvailableCount(
  sku: string,
  count: number
): Promise<void> {
  await redis.set(inventoryCountKey(sku), count.toString());
}

// ============================================================
// LOCK STATUS — Check if a cart holds a lock
// ============================================================

/**
 * Check if a specific cart has an active soft lock on a SKU.
 */
export async function hasActiveLock(
  sku: string,
  cartId: string
): Promise<boolean> {
  try {
    const exists = await redis.exists(softLockKey(sku, cartId));
    return exists === 1;
  } catch {
    return false;
  }
}

/**
 * Get the quantity locked by a specific cart for a SKU.
 * Returns 0 if no lock exists.
 */
export async function getLockedQuantity(
  sku: string,
  cartId: string
): Promise<number> {
  try {
    const value = await redis.get(softLockKey(sku, cartId));
    if (!value) return 0;
    // Value format: "quantity:timestamp"
    const quantity = parseInt(value.split(":")[0], 10);
    return isNaN(quantity) ? 0 : quantity;
  } catch {
    return 0;
  }
}

// ============================================================
// RECONCILIATION — Rebuild Redis state from PostgreSQL
// ============================================================

/**
 * Rebuild Redis inventory counts from PostgreSQL data.
 * Called by the reconciliation worker every 5 minutes.
 *
 * @param skuCounts - Map of SKU → available count from PostgreSQL
 */
export async function reconcileFromPostgres(
  skuCounts: Map<string, number>
): Promise<{ updated: number; errors: number }> {
  let updated = 0;
  let errors = 0;

  const pipeline = redis.pipeline();

  for (const [sku, count] of skuCounts) {
    pipeline.set(inventoryCountKey(sku), count.toString());
  }

  try {
    const results = await pipeline.exec();
    if (results) {
      for (const [err] of results) {
        if (err) {
          errors++;
        } else {
          updated++;
        }
      }
    }
  } catch (err) {
    console.error("[InventoryLock] reconcileFromPostgres pipeline failed:", err);
    errors = skuCounts.size;
  }

  return { updated, errors };
}
