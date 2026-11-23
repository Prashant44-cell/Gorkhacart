// ============================================================
// Gorkhacart — Inventory Controller
// HTTP routes for inventory operations
// ============================================================

import { Router, Request, Response, NextFunction } from "express";
import type { Router as RouterType } from "express";
import { ReserveStockSchema, ReleaseStockSchema } from "@gorkhakart/shared";
import * as inventoryService from "./inventory.service";
import { Errors } from "../../shared/middleware";

const router: RouterType = Router();

// ============================================================
// POST /api/inventory/reserve — Add to cart (Phase 1 soft lock)
// ============================================================

router.post(
  "/reserve",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = ReserveStockSchema.parse(req.body);
      const result = await inventoryService.addToCart(
        input.sku,
        input.quantity,
        input.cartId
      );

      if (!result.success) {
        if (result.error === "PRODUCT_NOT_FOUND") {
          throw Errors.notFound(`Product with SKU ${input.sku}`);
        }
        if (result.error === "INSUFFICIENT_STOCK") {
          throw Errors.insufficientStock(input.sku, result.availableCount);
        }
        if (result.error === "ALREADY_LOCKED") {
          throw Errors.lockExists(input.sku, input.cartId);
        }
        throw Errors.badRequest(result.error || "Failed to reserve stock");
      }

      res.status(200).json({
        success: true,
        data: {
          sku: input.sku,
          quantity: input.quantity,
          availableCount: result.availableCount,
          lockStatus: result.lockStatus,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================
// POST /api/inventory/release — Remove from cart
// ============================================================

router.post(
  "/release",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = ReleaseStockSchema.parse(req.body);
      const released = await inventoryService.removeFromCart(
        input.sku,
        input.quantity,
        input.cartId
      );

      res.status(200).json({
        success: released,
        data: {
          sku: input.sku,
          quantity: input.quantity,
          released,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================
// POST /api/inventory/checkout-lock — Initiate checkout (Phase 2)
// ============================================================

router.post(
  "/checkout-lock",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = ReserveStockSchema.parse(req.body);
      const result = await inventoryService.initiateCheckout(
        input.sku,
        input.quantity,
        input.cartId
      );

      if (!result.success) {
        if (result.error === "SOFT_LOCK_EXPIRED") {
          throw Errors.conflict(
            "Your cart reservation has expired. Please add the item again."
          );
        }
        throw Errors.conflict(result.error || "Failed to lock for checkout");
      }

      res.status(200).json({
        success: true,
        data: {
          lockId: result.lockId,
          message: "Inventory locked for checkout. Proceed to payment.",
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================
// GET /api/inventory/:sku/availability — Check stock
// ============================================================

router.get(
  "/:sku/availability",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { sku } = req.params;
      if (!sku) {
        throw Errors.badRequest("SKU parameter is required");
      }

      const availability = await inventoryService.getAvailability(sku);

      if (!availability) {
        throw Errors.notFound(`Inventory for SKU ${sku}`);
      }

      res.status(200).json({
        success: true,
        data: availability,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
