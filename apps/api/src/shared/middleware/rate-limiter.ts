// ============================================================
// Gorkhacart API — Rate Limiting Middleware
// ============================================================

import { Request, Response, NextFunction } from "express";

interface RateRecord {
  timestamps: number[];
}

const rateStore = new Map<string, RateRecord>();

// Clean up old entries every 5 minutes
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of rateStore.entries()) {
      record.timestamps = record.timestamps.filter((t) => now - t < 3600000);
      if (record.timestamps.length === 0) {
        rateStore.delete(ip);
      }
    }
  }, 5 * 60 * 1000).unref?.();
}

export function createRateLimiter(options: { windowMs: number; max: number; message?: string }) {
  const { windowMs, max, message = "Too many requests, please try again later." } = options;

  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || "127.0.0.1";
    const now = Date.now();
    const windowStart = now - windowMs;

    let record = rateStore.get(`${windowMs}:${max}:${ip}`);
    if (!record) {
      record = { timestamps: [] };
      rateStore.set(`${windowMs}:${max}:${ip}`, record);
    }

    record.timestamps = record.timestamps.filter((t) => t > windowStart);

    if (record.timestamps.length >= max) {
      const oldest = record.timestamps[0] || now;
      const retryAfterSeconds = Math.ceil((oldest + windowMs - now) / 1000);

      res.setHeader("Retry-After", String(Math.max(1, retryAfterSeconds)));
      res.setHeader("X-RateLimit-Limit", String(max));
      res.setHeader("X-RateLimit-Remaining", "0");
      res.status(429).json({
        status: 429,
        code: "TOO_MANY_REQUESTS",
        error: message,
      });
      return;
    }

    record.timestamps.push(now);
    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(max - record.timestamps.length));
    next();
  };
}
