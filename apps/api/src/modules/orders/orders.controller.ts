import { Router, Response, NextFunction } from "express";
import { requireAuth, AuthRequest } from "../../shared/middleware";
import prisma from "../../shared/db/client";

const router: Router = Router();

router.get("/my-orders", requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user.id;

    // First, find the customer record for this user
    const customer = await prisma.customer.findUnique({
      where: { userId }
    });

    if (!customer) {
      return res.status(200).json({ success: true, data: [] });
    }

    const orders = await prisma.order.findMany({
      where: { customerId: customer.id },
      include: {
        items: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Ensure BigInt serialization is handled correctly if any BigInt fields exist in the response
    // Express JSON doesn't handle BigInt by default.
    const serializeBigInt = (obj: any): any => {
      return JSON.parse(JSON.stringify(obj, (key, value) =>
        typeof value === 'bigint'
          ? value.toString()
          : value 
      ));
    };

    res.status(200).json({
      success: true,
      data: serializeBigInt(orders)
    });
  } catch (err) {
    next(err);
  }
});

export default router;
