import { Router, Request, Response, NextFunction } from "express";
import type { Router as RouterType } from "express";
import { catalogStore } from "./catalog.store";
import { requireAuth, requireRoles, AuthRequest } from "../../shared/middleware";
import prisma from "../../shared/db/client";
import { z } from "zod";

const router: RouterType = Router();

const SellerApplicationSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  ownerName: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^9[78]\d{8}$/, "Enter a valid 10-digit Nepali mobile number."),
  city: z.string().trim().min(2).max(80),
  panNumber: z.string().trim().regex(/^\d{9}$/, "PAN/VAT number must contain 9 digits."),
  category: z.string().trim().min(2).max(80),
});

// Customer submits business details for manual KYM review. No seller access is granted here.
router.post("/applications", requireAuth, requireRoles("ADMIN"), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const input = SellerApplicationSchema.parse(req.body);
    const application = await prisma.sellerApplication.upsert({
      where: { userId: req.user.id },
      create: { userId: req.user.id, ...input },
      update: { ...input, status: "PENDING_REVIEW", reviewedAt: null, reviewedByUserId: null },
    });
    res.status(201).json({ success: true, data: application, message: "Seller application submitted for administrator review." });
  } catch (error) {
    next(error);
  }
});

router.get("/applications", requireAuth, requireRoles("ADMIN"), async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const applications = await prisma.sellerApplication.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.status(200).json({ success: true, data: applications });
  } catch (error) {
    next(error);
  }
});

router.patch("/applications/:id", requireAuth, requireRoles("ADMIN"), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const status = z.enum(["APPROVED", "REJECTED"]).parse(req.body.status);
    const application = await prisma.$transaction(async (tx) => {
      const updated = await tx.sellerApplication.update({
        where: { id: req.params.id },
        data: { status, reviewedAt: new Date(), reviewedByUserId: req.user.id },
      });
      if (status === "APPROVED") {
        await tx.user.update({ where: { id: updated.userId }, data: { role: "SELLER" } });
        await tx.seller.upsert({
          where: { userId: updated.userId },
          create: { userId: updated.userId, shopName: updated.businessName, verificationStatus: "Verified", documents: [{ panNumber: updated.panNumber, city: updated.city, category: updated.category }] },
          update: { shopName: updated.businessName, verificationStatus: "Verified" },
        });
      }
      return updated;
    });
    res.status(200).json({ success: true, data: application, message: `Seller application ${status.toLowerCase()}.` });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// GET /api/sellers — List all registered seller shops
// ============================================================
router.get("/", requireAuth, requireRoles("ADMIN"), (_req: Request, res: Response) => {
  const sellers = catalogStore.getSellers();
  res.status(200).json({
    success: true,
    data: sellers,
  });
});

// ============================================================
// GET /api/sellers/:id — Get seller shop details & items
// ============================================================
router.get("/:id", requireAuth, requireRoles("ADMIN"), (req: Request, res: Response) => {
  const { id } = req.params;
  const seller = catalogStore.getSellerById(id);

  if (!seller) {
    return res.status(404).json({
      success: false,
      error: `Seller shop ${id} not found`,
    });
  }

  const products = catalogStore.getProducts({ sellerId: id });

  res.status(200).json({
    success: true,
    data: {
      seller,
      products,
      totalProducts: products.length,
    },
  });
});

// ============================================================
// POST /api/sellers — Register a new seller shop
// ============================================================
router.post("/", requireAuth, requireRoles("ADMIN"), (req: Request, res: Response) => {
  try {
    const { name, ownerName, email, phone, city, panNumber, category } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: "Store / Shop Name is required.",
      });
    }

    const newSeller = catalogStore.addSeller({
      name,
      ownerName,
      email,
      phone,
      city,
      panNumber,
      category,
    });

    res.status(201).json({
      success: true,
      message: "Seller shop registered successfully on Gorkhacart!",
      data: newSeller,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || "Failed to register seller shop.",
    });
  }
});

export default router;
