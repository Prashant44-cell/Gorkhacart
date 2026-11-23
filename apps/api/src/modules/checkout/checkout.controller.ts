import { Router, Request, Response, NextFunction } from "express";
import type { Router as RouterType } from "express";
import * as inventoryService from "../inventory/inventory.service";
import { Errors, requireAuth, AuthRequest } from "../../shared/middleware";
import { z } from "zod";
import prisma from "../../shared/db/client";

const router: RouterType = Router();

const CheckoutConfirmSchema = z.object({
  sku: z.string(),
  quantity: z.number().int().min(1),
  cartId: z.string().uuid(),
  paymentMethod: z.string().default("test_stripe_token")
});

router.post("/confirm", requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const input = CheckoutConfirmSchema.parse(req.body);

    // This simulates the Stripe Webhook arriving or immediate confirmation
    // Note: In reality, we'd initiateCheckout first, then Stripe processes, then webhook confirms.
    // For V1 MVP simulation, we assume initiateCheckout was already called and we're confirming.
    
    // Convert hard lock to permanent sale
    const confirmed = await inventoryService.confirmPayment(input.sku, input.quantity, input.cartId);

    if (!confirmed) {
      throw Errors.badRequest("Could not confirm payment. Inventory lock may have expired or was invalid.");
    }

    // Simulate order creation in DB
    const orderNumber = `ORD-${Date.now()}`;
    const product = await prisma.product.findUnique({ where: { sku: input.sku }});
    
    if (product) {
      const userId = req.user.id;
      let customer = await prisma.customer.findUnique({ where: { userId }});
      if (!customer) {
        customer = await prisma.customer.create({ data: { userId } });
      }

      await prisma.order.create({
        data: {
          orderNumber,
          customerId: customer.id, 
          cartId: input.cartId,
          status: "confirmed",
          totalCents: product.priceCents * BigInt(input.quantity),
          items: {
            create: {
              sku: input.sku,
              name: product.name,
              quantity: input.quantity,
              unitPriceCents: product.priceCents,
            }
          }
        }
      });
    }

    res.status(200).json({
      success: true,
      data: {
        orderNumber,
        message: "Payment confirmed and order created. Inventory reserved permanently."
      }
    });

  } catch (err) {
    next(err);
  }
});

export default router;
