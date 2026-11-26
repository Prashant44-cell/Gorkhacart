// ============================================================
// Gorkhacart — Inventory Reconciler Worker
//
// Runs every 5 minutes to ensure Redis inventory counts match
// PostgreSQL (the source of truth).
//
// Handles edge cases:
// - Redis crash/restart losing in-memory counts
// - Soft lock TTL expiry in Redis without corresponding PG cleanup
// - Network partitions causing Redis DECR without PG update
// ============================================================

import cron from "node-cron";
import * as inventoryRepo from "../modules/inventory/inventory.repository";
import * as redisLock from "../shared/redis/inventory-lock";

const INTERVAL_SECONDS = parseInt(
  process.env.RECONCILIATION_INTERVAL_SECONDS || "300",
  10
);

let isRunning = false;
let dbWarned = false;

/**
 * Reconcile Redis inventory counts with PostgreSQL.
 *
 * Strategy: PostgreSQL is always the source of truth.
 * We overwrite Redis counts from PG data.
 */
async function reconcile(): Promise<void> {
  if (isRunning) {
    console.log("[Reconciler] Previous run still in progress, skipping");
    return;
  }

  isRunning = true;
  const startTime = Date.now();

  try {
    // Get all inventory counts from PostgreSQL
    const pgCounts = await inventoryRepo.getAllInventoryCounts();
    if (dbWarned) {
      console.log("[Reconciler] Database connection restored. Resuming reconciliation.");
      dbWarned = false;
    }

    if (pgCounts.size === 0) {
      console.log("[Reconciler] No inventory records found in PostgreSQL");
      return;
    }

    // Check each SKU against Redis
    let matches = 0;
    let mismatches = 0;
    const mismatchDetails: Array<{
      sku: string;
      redis: number | null;
      postgres: number;
    }> = [];

    for (const [sku, pgCount] of pgCounts) {
      const redisCount = await redisLock.getAvailableCount(sku);

      if (redisCount === pgCount) {
        matches++;
      } else {
        mismatches++;
        mismatchDetails.push({ sku, redis: redisCount, postgres: pgCount });
      }
    }

    // If there are mismatches, rebuild Redis from PostgreSQL
    if (mismatches > 0) {
      console.warn(
        `[Reconciler] Found ${mismatches} mismatch(es) out of ${pgCounts.size} SKUs:`
      );
      for (const detail of mismatchDetails) {
        console.warn(
          `  SKU=${detail.sku}: Redis=${detail.redis ?? "NULL"}, PG=${detail.postgres}`
        );
      }

      const result = await redisLock.reconcileFromPostgres(pgCounts);
      console.log(
        `[Reconciler] Rebuilt Redis: ${result.updated} updated, ${result.errors} errors`
      );
    }

    const elapsed = Date.now() - startTime;
    console.log(
      `[Reconciler] Complete in ${elapsed}ms: ${pgCounts.size} SKUs checked, ${matches} matched, ${mismatches} reconciled`
    );
  } catch (err: any) {
    const isConnError =
      err?.name === "PrismaClientInitializationError" ||
      err?.message?.includes("Can't reach database server") ||
      err?.code === "P1001";

    if (isConnError) {
      if (!dbWarned) {
        console.warn("[Reconciler] Database unavailable at configured host. Pausing reconciliation until connected.");
        dbWarned = true;
      }
    } else {
      console.error("[Reconciler] Worker error:", err);
    }
  } finally {
    isRunning = false;
  }
}

/**
 * Start the inventory reconciliation worker.
 */
export function startReconciliationWorker(): void {
  const intervalMinutes = Math.max(1, Math.ceil(INTERVAL_SECONDS / 60));
  const cronExpression = `*/${intervalMinutes} * * * *`;

  console.log(
    `[Reconciler] Worker started (interval: ${INTERVAL_SECONDS}s, cron: ${cronExpression})`
  );

  cron.schedule(cronExpression, reconcile);

  // Run once on startup to ensure Redis is in sync
  reconcile();
}
