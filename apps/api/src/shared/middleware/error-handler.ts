// ============================================================
// Gorkhacart — Error Handling Middleware
// ============================================================

import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

/**
 * Standardized API error response
 */
export interface ApiError {
  status: number;
  code: string;
  message: string;
  details?: unknown;
}

/**
 * Application error class with HTTP status code
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "AppError";
  }
}

// Common error factories
export const Errors = {
  notFound: (resource: string) =>
    new AppError(404, "NOT_FOUND", `${resource} not found`),

  conflict: (message: string) =>
    new AppError(409, "CONFLICT", message),

  insufficientStock: (sku: string, available: number) =>
    new AppError(409, "INSUFFICIENT_STOCK", `SKU ${sku} has only ${available} units available`),

  lockExists: (sku: string, cartId: string) =>
    new AppError(409, "LOCK_EXISTS", `Cart ${cartId} already holds a lock on SKU ${sku}`),

  badRequest: (message: string) =>
    new AppError(400, "BAD_REQUEST", message),

  unauthorized: (message: string) =>
    new AppError(401, "UNAUTHORIZED", message),

  forbidden: (message: string) =>
    new AppError(403, "FORBIDDEN", message),

  internal: (message: string = "An unexpected error occurred") =>
    new AppError(500, "INTERNAL_ERROR", message),
};

/**
 * Global error handler middleware.
 * Catches AppError, ZodError (validation), and unknown errors.
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const rawCode = (err as Error & { code?: string }).code;
  const rawMessage = String(err?.message || "");
  if (rawMessage.includes("CORS policy violation")) {
    res.status(403).json({
      status: 403,
      code: "CORS_FORBIDDEN",
      message: "This origin is not permitted to access the API.",
    } satisfies ApiError);
    return;
  }
  const databaseUnavailable = ["P1001", "P1002", "P1008", "P1017"].includes(rawCode || "") ||
    rawMessage.includes("Can't reach database server") || rawMessage.includes("ECONNREFUSED");

  if (databaseUnavailable) {
    res.status(503).json({
      status: 503,
      code: "DATABASE_UNAVAILABLE",
      message: "The service is temporarily unable to reach its database. Please try again shortly.",
    } satisfies ApiError);
    return;
  }

  // Zod validation errors
  if (err instanceof ZodError) {
    res.status(400).json({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Request validation failed",
      details: err.errors.map((e) => ({
        field: e.path.join("."),
        message: e.message,
      })),
    } satisfies ApiError);
    return;
  }

  // Application errors (intentional)
  if (err instanceof AppError) {
    const publicMessage = process.env.NODE_ENV === "production" && err.statusCode >= 500
      ? "An unexpected error occurred"
      : err.message;
    res.status(err.statusCode).json({
      status: err.statusCode,
      code: err.code,
      message: publicMessage,
      ...(process.env.NODE_ENV !== "production" && err.details !== undefined ? { details: err.details } : {}),
    } satisfies ApiError);
    return;
  }

  // Unknown errors (bugs) — log full stack, return generic message
  console.error("[UNHANDLED ERROR]", err);
  res.status(500).json({
    status: 500,
    code: "INTERNAL_ERROR",
    message: "An unexpected error occurred",
  } satisfies ApiError);
}
