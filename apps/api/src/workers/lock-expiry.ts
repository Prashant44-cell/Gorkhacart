// ============================================================
// Gorkhacart — Lock Expiry Worker
//
// Runs every 60 seconds to find and release expired inventory locks.
// Handles both soft locks (Redis TTL expired but PG record remains)
// and hard locks (checkout abandoned after payment initiation).
// ============================================================

import cron from "node-cron";
import * as inventoryRepo from "../modules/inventory/inventory.repository";
import { softUnlock } from "../shared/redis/inventory-lock";

const INTERVAL_SECONDS = parseInt(
  process.env.LOCK_EXPIRY_CHECK_INTERVAL_SECONDS || "60",
  10
);

let isRunning = false;
let dbWarned = false;

/**
 * Process all expired locks:
 * 1. Query PostgreSQL for locks past their expiresAt
 * 2. For each expired lock:
 *    a. Release in PostgreSQL (restore available_quantity if hard locked)
 *    b. Release in Redis (INCR count, delete lock key)
 */
async function processExpiredLocks(): Promise<void> {
  if (isRunning) {
    console.log("[LockExpiry] Previous run still in progress, skipping");
    return;
  }

  isRunning = true;

  try {
    const expiredLocks = await inventoryRepo.findExpiredLocks();
    if (dbWarned) {
      console.log("[LockExpiry] Database connection restored. Resuming lock monitoring.");
      dbWarned = false;
    }

    if (expiredLocks.length === 0) {
      return;
    }

    console.log(
      `[LockExpiry] Found ${expiredLocks.length} expired lock(s), processing...`
    );

    let released = 0;
    let failed = 0;

    for (const lock of expiredLocks) {
      try {
        // Release in PostgreSQL
        const pgReleased = await inventoryRepo.releaseExpiredLock(lock);

        // Release in Redis (idempotent — safe even if Redis lock already expired via TTL)
        await softUnlock(lock.sku, lock.quantity, lock.cartId);

        if (pgReleased) {
          released++;
        }
      } catch (err) {
        failed++;
        console.error(
          `[LockExpiry] Failed to release lock ${lock.id}:`,
          err
        );
      }
    }

    console.log(
      `[LockExpiry] Processed: ${released} released, ${failed} failed`
    );
  } catch (err: any) {
    const isConnError =
      err?.name === "PrismaClientInitializationError" ||
      err?.message?.includes("Can't reach database server") ||
      err?.code === "P1001";

    if (isConnError) {
      if (!dbWarned) {
        console.warn("[LockExpiry] Database unavailable at configured host. Pausing lock processing until connected.");
        dbWarned = true;
      }
    } else {
      console.error("[LockExpiry] Worker error:", err);
    }
  } finally {
    isRunning = false;
  }
}

/**
 * Start the lock expiry worker.
 * Uses node-cron for precise scheduling.
 */
export function startLockExpiryWorker(): void {
  // Convert seconds to cron expression
  // For 60 seconds: "* * * * *" (every minute)
  const cronExpression =
    INTERVAL_SECONDS <= 60
      ? "* * * * *"
      : `*/${Math.ceil(INTERVAL_SECONDS / 60)} * * * *`;

  console.log(
    `[LockExpiry] Worker started (interval: ${INTERVAL_SECONDS}s, cron: ${cronExpression})`
  );

  cron.schedule(cronExpression, processExpiredLocks);

  // Run once immediately on startup to clean any stale locks
  processExpiredLocks();
}
