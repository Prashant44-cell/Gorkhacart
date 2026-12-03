// ============================================================
// Gorkhacart — API Server Entry Point
//
// Express monolith with modular route mounting, health checks,
// and background worker initialization.
// ============================================================

import express from "express";
import cors from "cors";
import helmet from "helmet";
import prisma from "./shared/db/client";
import { isRedisHealthy } from "./shared/redis/client";
import { errorHandler } from "./shared/middleware";
import inventoryController from "./modules/inventory/inventory.controller";
import catalogController from "./modules/catalog/catalog.controller";
import sellersController from "./modules/catalog/sellers.controller";
import checkoutController from "./modules/checkout/checkout.controller";
import authController from "./modules/auth/auth.controller";
import ordersController from "./modules/orders/orders.controller";
import { startLockExpiryWorker } from "./workers/lock-expiry";
import { startReconciliationWorker } from "./workers/inventory-reconciler";

const app = express();
const PORT = parseInt(process.env.PORT || "4000", 10);

// ============================================================
// Middleware
// ============================================================

app.disable("x-powered-by");
app.use(helmet());

// Security: Whitelist CORS origins strictly
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""));

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or server-to-server)
      const developmentOrigins = ["http://localhost:3000", "http://127.0.0.1:3000"];
      if (!origin || allowedOrigins.includes(origin) || (process.env.NODE_ENV !== "production" && developmentOrigins.includes(origin))) {
        callback(null, true);
      } else {
        callback(new Error("CORS policy violation: Access from origin disallowed."));
      }
    },
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    credentials: true,
    maxAge: 86400,
  })
);

// Payload size limit to prevent memory-exhaustion denial of service
app.use(express.json({ limit: "2mb" }));

// Rate limiters for protection against brute force and abuse
import { createRateLimiter } from "./shared/middleware";
const authLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 20, message: "Too many authentication attempts. Please try again in 1 minute." });
const generalLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 120, message: "Too many requests. Please slow down." });

app.use("/api", generalLimiter);

// ============================================================
// Health Check — Returns DB + Redis connectivity status
// ============================================================

const HEALTH_CACHE_MS = 5000;
let healthCache: { database: boolean; redis: boolean; expiresAt: number } | null = null;
let healthProbe: Promise<{ database: boolean; redis: boolean }> | null = null;

app.get("/api/health", async (_req, res) => {
  if (!healthCache || healthCache.expiresAt <= Date.now()) {
    if (!healthProbe) {
    healthProbe = Promise.all([
      prisma.$queryRaw`SELECT 1`.then(() => true).catch(() => false),
      isRedisHealthy().catch(() => false),
    ]).then(([database, redis]) => {
      healthCache = { database, redis, expiresAt: Date.now() + HEALTH_CACHE_MS };
      return { database, redis };
    }).finally(() => { healthProbe = null; });
    }
  }
  const checksResult = healthCache && healthCache.expiresAt > Date.now()
    ? { database: healthCache.database, redis: healthCache.redis }
    : await healthProbe;
  const checks = { server: true, ...checksResult, timestamp: new Date().toISOString(), uptime: process.uptime() };

  const isHealthy = checks.database && checks.redis;

  res.set("Cache-Control", "no-store");
  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? "healthy" : "degraded",
    checks,
  });
});

// ============================================================
// API Routes
// ============================================================

// Inventory mutations require ownership-bound reservations before they can be exposed.
app.use("/api/inventory", (_req, res) => res.status(503).json({ error: "Inventory operations are unavailable." }));
app.use("/api/catalog", catalogController);
app.use("/api/sellers", (_req, res) => res.status(410).json({ error: "Seller access is no longer available." }));
app.use("/api/checkout", (_req, res) => res.status(503).json({ error: "Checkout is unavailable." }));
app.use("/api/auth", authLimiter, authController);
app.use("/api/orders", ordersController);

// ============================================================
// Global Error Handler (must be LAST middleware)
// ============================================================

app.use(errorHandler);

// ============================================================
// Server Start
// ============================================================

async function start(): Promise<void> {
  try {
    // Attempt database connection
    let databaseConnected = false;
    try {
      await prisma.$connect();
      databaseConnected = true;
      console.log("[DB] PostgreSQL connected");
    } catch (dbErr) {
      console.warn("[DB] PostgreSQL at localhost:5432 not reachable. Server will run in standalone fallback mode.");
    }

    // Verify Redis connection
    try {
      const redisOk = await isRedisHealthy();
      if (redisOk) {
        console.log("[Redis] Connected and healthy");
      } else {
        console.warn("[Redis] Not responding — continuing in fallback mode");
      }
    } catch (redisErr) {
      console.warn("[Redis] Check skipped — continuing in fallback mode");
    }

    // Attempt background workers
    if (databaseConnected) {
      try {
        startLockExpiryWorker();
        startReconciliationWorker();
      } catch (workerErr) {
        console.warn("[Workers] Background workers paused in fallback mode");
      }
    } else {
      console.warn("[Workers] Background workers disabled until PostgreSQL is reachable.");
    }

    // Start HTTP server
    app.listen(PORT, () => {
      console.log(`
╔══════════════════════════════════════════╗
║   🛒 Gorkhacart API Server              ║
║   Running on http://localhost:${PORT}      ║
║   Environment: ${process.env.NODE_ENV || "development"}          ║
║   Status: Ready (Serving API endpoints)  ║
╚══════════════════════════════════════════╝
      `);
    });
  } catch (err) {
    console.error("[Server] Unexpected error starting server:", err);
  }
}

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("[Server] SIGTERM received, shutting down...");
  await prisma.$disconnect();
  process.exit(0);
});

process.on("SIGINT", async () => {
  console.log("[Server] SIGINT received, shutting down...");
  await prisma.$disconnect();
  process.exit(0);
});

start();
