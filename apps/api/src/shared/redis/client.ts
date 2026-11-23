// ============================================================
// Gorkhacart — Redis Client
// ioredis with reconnect logic and error handling
// ============================================================

import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

export const redis = new Redis(REDIS_URL, {
  maxRetriesPerRequest: 3,
  retryStrategy(times: number) {
    if (times > 5) {
      console.warn("[Redis] Maximum reconnect attempts reached. Continuing in fallback mode.");
      return null;
    }
    const delay = Math.min(times * 100, 1000);
    return delay;
  },
  reconnectOnError(err: Error) {
    // Reconnect on READONLY errors (failover scenario)
    const targetError = "READONLY";
    if (err.message.includes(targetError)) {
      return true;
    }
    return false;
  },
});

redis.on("connect", () => {
  console.log("[Redis] Connected");
});

redis.on("error", (err: Error) => {
  console.error("[Redis] Connection error:", err.message);
});

redis.on("close", () => {
  console.warn("[Redis] Connection closed");
});

/**
 * Check if Redis is healthy and responding
 */
export async function isRedisHealthy(): Promise<boolean> {
  try {
    const result = await redis.ping();
    return result === "PONG";
  } catch {
    return false;
  }
}

export default redis;
