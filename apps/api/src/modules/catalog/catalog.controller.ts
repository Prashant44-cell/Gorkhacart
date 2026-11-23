import { Router, Request, Response, NextFunction } from "express";
import type { Router as RouterType } from "express";
import { catalogStore } from "./catalog.store";
import { classifyItem, calculateNepalTax } from "@gorkhakart/shared";
import { Errors, requireAuth, requireRoles } from "../../shared/middleware";

const router: RouterType = Router();

// ============================================================
// 1. GET /api/catalog/products — List all products
// ============================================================
router.get("/products", async (req: Request, res: Response) => {
  try {
    const category = req.query.category as string;
    const sellerId = req.query.sellerId as string;
    const query = (req.query.q || req.query.query) as string;
    const minPrice = req.query.minPrice ? parseFloat(req.query.minPrice as string) : undefined;
    const maxPrice = req.query.maxPrice ? parseFloat(req.query.maxPrice as string) : undefined;
    const sort = req.query.sort as string;
    const page = parseInt((req.query.page as string) || "1", 10);
    const pageSize = parseInt((req.query.pageSize as string) || "50", 10);

    const allProducts = catalogStore.getProducts({
      category,
      sellerId,
      query,
      minPrice,
      maxPrice,
      sort,
    });

    const total = allProducts.length;
    const startIndex = (page - 1) * pageSize;
    const paginated = allProducts.slice(startIndex, startIndex + pageSize);

    res.status(200).json({
      success: true,
      data: {
        items: paginated.map(product => ({ ...product, sellerShop: undefined })),
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize) || 1,
      },
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || "Failed to retrieve products",
    });
  }
});

// ============================================================
// 2. GET /api/catalog/products/:skuOrId — Single product details
// ============================================================
router.get("/products/:sku", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { sku } = req.params;
    const product = catalogStore.getProductByIdOrSku(sku);

    if (!product) {
      throw Errors.notFound(`Product with identifier ${sku}`);
    }

    res.status(200).json({
      success: true,
      data: { ...product, sellerShop: undefined },
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// 3. POST /api/catalog/products — Add Item by Seller Shop
// ============================================================
router.post("/products", requireAuth, requireRoles("ADMIN"), async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      basePrice,
      category,
      subcategory,
      brand,
      sku,
      totalStock,
      images,
      specs,
      sellerId,
      madeInNepal,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: "Product title/name is required.",
      });
    }

    const newProduct = catalogStore.addProduct({
      name,
      description,
      basePrice: Number(basePrice) || 100,
      category,
      subcategory,
      brand,
      sku,
      totalStock: Number(totalStock) || 10,
      images: Array.isArray(images) && images.length > 0 ? images : undefined,
      specs,
      sellerId,
      madeInNepal: madeInNepal !== undefined ? Boolean(madeInNepal) : true,
    });

    res.status(201).json({
      success: true,
      message: "Item added successfully to Gorkhacart marketplace!",
      data: newProduct,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || "Failed to add product.",
    });
  }
});

// ============================================================
// 4. DELETE /api/catalog/products/:id — Remove product
// ============================================================
router.delete("/products/:id", requireAuth, requireRoles("ADMIN"), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const removed = catalogStore.deleteProduct(id);

    if (!removed) {
      return res.status(404).json({
        success: false,
        error: `Product ${id} not found`,
      });
    }

    res.status(200).json({
      success: true,
      message: "Product removed from marketplace.",
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || "Failed to delete product.",
    });
  }
});

// ============================================================
// 5. POST /api/catalog/clear-all — Remove ALL products
// ============================================================
router.post("/clear-all", requireAuth, requireRoles("ADMIN"), async (_req: Request, res: Response) => {
  try {
    catalogStore.clearAllProducts();
    res.status(200).json({
      success: true,
      message: "All marketplace items have been cleared as requested.",
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || "Failed to clear products.",
    });
  }
});

// ============================================================
// 6. POST /api/catalog/classify — Smart Category Classifier
// ============================================================
router.post("/classify", async (req: Request, res: Response) => {
  try {
    const { name, description, basePrice } = req.body;
    const result = classifyItem(name || "", description || "", Number(basePrice) || 1000);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || "Failed to classify item",
    });
  }
});

// ============================================================
// 7. POST /api/catalog/tax-calculate — Nepal Tax System Engine
// ============================================================
router.post("/tax-calculate", async (req: Request, res: Response) => {
  try {
    const { category, basePrice } = req.body;
    const calculation = calculateNepalTax(category || "General Merchandise", Number(basePrice) || 0);

    res.status(200).json({
      success: true,
      data: calculation,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || "Failed to calculate Nepal tax",
    });
  }
});

export default router;
