import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { CatalogValidationError, webCatalogStore } from "@/lib/catalog-store";
import { CATEGORIES } from "@/lib/categories";
import {
  getCustomerSession,
  isAllowedSameOrigin,
  requireAdminSession,
} from "@/lib/session";
import { PersistenceError } from "@/lib/product-system/storage";
import { upsertVariantWarehouseStock } from "@/lib/product-system/warehouses";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function handleStoreError(error: unknown, fallbackMessage: string) {
  if (error instanceof PersistenceError) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 503 }
    );
  }
  if (error instanceof CatalogValidationError) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
  return NextResponse.json(
    { success: false, error: publicApiError(error, fallbackMessage) },
    { status: 500 }
  );
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") || "").toLowerCase().trim();
    const categorySlug = searchParams.get("category") || "";
    const sellerId = searchParams.get("sellerId") || "";
    const tag = searchParams.get("tag") || "";
    const minPrice = searchParams.get("minPrice")
      ? parseFloat(searchParams.get("minPrice")!)
      : undefined;
    const maxPrice = searchParams.get("maxPrice")
      ? parseFloat(searchParams.get("maxPrice")!)
      : undefined;
    const sort = searchParams.get("sort") || "relevance";
    const page = Math.max(
      1,
      Math.min(100000, parseInt(searchParams.get("page") || "1", 10) || 1)
    );
    const pageSize = Math.max(
      1,
      Math.min(100, parseInt(searchParams.get("pageSize") || "50", 10) || 50)
    );
    const requestedInactive = searchParams.get("includeInactive") === "true";
    if (requestedInactive && !requireAdminSession(request)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Administrator authorization is required to view inactive products.",
        },
        { status: 403 }
      );
    }

    let categoryName = categorySlug;
    if (categorySlug) {
      const activeCats = webCatalogStore.getActiveCategories();
      const found = activeCats.find((c) => c.slug === categorySlug);
      if (found) {
        categoryName = found.name;
      } else {
        const foundCat = CATEGORIES.find((c) => c.slug === categorySlug);
        if (foundCat) categoryName = foundCat.name;
      }
    }

    let allItems = webCatalogStore.getProducts({
      category: categoryName,
      sellerId,
      query,
      minPrice,
      maxPrice,
      sort,
      includeInactive: requestedInactive,
    });

    if (tag === "made-in-nepal") {
      allItems = allItems.filter((p) => p.madeInNepal !== false);
    }

    const total = allItems.length;
    const startIndex = (page - 1) * pageSize;
    const paginatedItems = allItems.slice(startIndex, startIndex + pageSize);

    return NextResponse.json(
      {
        success: true,
        data: {
          items: paginatedItems.map(({ sellerShop: _omit, ...product }) => product),
          total,
          page,
          pageSize,
          totalPages: Math.ceil(total / pageSize) || 1,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, private",
        },
      }
    );
  } catch (error) {
    return handleStoreError(error, "Failed to retrieve products");
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json(
        { success: false, error: "Invalid request origin." },
        { status: 403 }
      );
    }

    const session = requireAdminSession(request);
    if (!session) {
      const isCustomer = Boolean(getCustomerSession(request));
      return NextResponse.json(
        {
          success: false,
          error:
            "Authentication required. Only administrators can list products.",
        },
        { status: isCustomer ? 403 : 401 }
      );
    }

    const sellerId = session.sellerId || session.id;
    const sellerName = "Gorkhacart";

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { success: false, error: "Malformed JSON payload." },
        { status: 400 }
      );
    }

    const {
      name,
      slug,
      shortDescription,
      description,
      basePrice,
      compareAtPrice,
      taxCategory,
      category,
      subcategory,
      brand,
      sku,
      totalStock,
      images,
      productImages,
      specs,
      specifications,
      boxContents,
      packageContents,
      compatibility,
      warranty,
      warrantyDetails,
      usageInstructions,
      careInstructions,
      returnPolicySummary,
      variants,
      madeInNepal,
      weightKg,
      deliveryEligible,
      fragile,
      sensitive,
      requiresInsurance,
      hubToDoorRequired,
      blockedRelatedIds,
      seoTitle,
      seoDescription,
      status,
      warehouseId,
    } = body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 200 ||
      !Number.isFinite(Number(basePrice)) ||
      Number(basePrice) <= 0 ||
      !Number.isSafeInteger(Number(totalStock ?? 0)) ||
      Number(totalStock ?? 0) < 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "A product name, positive price and non-negative whole stock count are required.",
        },
        { status: 400 }
      );
    }

    const newProduct = webCatalogStore.addProduct({
      name,
      slug: typeof slug === "string" ? slug : undefined,
      shortDescription:
        typeof shortDescription === "string" ? shortDescription : undefined,
      description: typeof description === "string" ? description : "",
      basePrice: Number(basePrice),
      compareAtPrice:
        compareAtPrice !== undefined && compareAtPrice !== null && compareAtPrice !== ""
          ? Number(compareAtPrice)
          : undefined,
      taxCategory: typeof taxCategory === "string" ? taxCategory : undefined,
      category: typeof category === "string" ? category : undefined,
      subcategory: typeof subcategory === "string" ? subcategory : undefined,
      brand: typeof brand === "string" ? brand : undefined,
      sku: typeof sku === "string" ? sku : undefined,
      totalStock: Number(totalStock ?? 0),
      images: Array.isArray(images) && images.length > 0 ? (images as string[]) : undefined,
      productImages: Array.isArray(productImages)
        ? (productImages as never[])
        : undefined,
      specs: specs && typeof specs === "object" ? (specs as Record<string, unknown>) : undefined,
      specifications: Array.isArray(specifications)
        ? (specifications as never[])
        : undefined,
      boxContents: Array.isArray(boxContents) ? (boxContents as never[]) : undefined,
      packageContents: Array.isArray(packageContents)
        ? (packageContents as string[])
        : undefined,
      compatibility: Array.isArray(compatibility)
        ? (compatibility as string[])
        : undefined,
      warranty: typeof warranty === "string" ? warranty : undefined,
      warrantyDetails:
        warrantyDetails && typeof warrantyDetails === "object"
          ? (warrantyDetails as never)
          : undefined,
      usageInstructions:
        typeof usageInstructions === "string" ? usageInstructions : undefined,
      careInstructions:
        typeof careInstructions === "string" ? careInstructions : undefined,
      returnPolicySummary:
        typeof returnPolicySummary === "string" ? returnPolicySummary : undefined,
      variants: Array.isArray(variants) ? (variants as never[]) : undefined,
      weightKg:
        weightKg !== undefined && Number.isFinite(Number(weightKg))
          ? Number(weightKg)
          : undefined,
      deliveryEligible:
        deliveryEligible !== undefined ? Boolean(deliveryEligible) : true,
      fragile: fragile !== undefined ? Boolean(fragile) : undefined,
      sensitive: sensitive !== undefined ? Boolean(sensitive) : undefined,
      requiresInsurance:
        requiresInsurance !== undefined ? Boolean(requiresInsurance) : undefined,
      hubToDoorRequired:
        hubToDoorRequired !== undefined ? Boolean(hubToDoorRequired) : undefined,
      blockedRelatedIds: Array.isArray(blockedRelatedIds)
        ? (blockedRelatedIds as string[])
        : undefined,
      seoTitle: typeof seoTitle === "string" ? seoTitle : undefined,
      seoDescription:
        typeof seoDescription === "string" ? seoDescription : undefined,
      status:
        typeof status === "string" &&
        ["DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED"].includes(status.toUpperCase())
          ? (status.toUpperCase() as "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED")
          : "ACTIVE",
      sellerId,
      sellerShop: {
        id: sellerId,
        name: sellerName,
        ownerName: sellerName,
        email: "",
        phone: "",
        city: "Nepal",
        panNumber: "Registered",
        category: typeof category === "string" && category ? category : "General Merchandise",
        verified: true,
      },
      madeInNepal: madeInNepal !== undefined ? Boolean(madeInNepal) : true,
      actorId: session.id,
    });

    // Seed warehouse stock records when variants and/or warehouseId provided
    const targetWhId = typeof warehouseId === "string" && warehouseId ? warehouseId : undefined;
    if (Array.isArray(newProduct.variants) && newProduct.variants.length > 0 && targetWhId) {
      for (const variant of newProduct.variants) {
        upsertVariantWarehouseStock({
          variantId: variant.id,
          sku: variant.sku,
          warehouseId: targetWhId,
          availableQuantity: variant.stock,
          reason: `Initial stock for ${newProduct.name} (${variant.sku})`,
          actorId: session.id,
        });
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: "Product listed successfully on Gorkhacart!",
        data: newProduct,
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, private",
        },
      }
    );
  } catch (error) {
    return handleStoreError(error, "Failed to add product");
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json(
        { success: false, error: "Invalid request origin." },
        { status: 403 }
      );
    }

    const session = requireAdminSession(request);
    if (!session) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Administrator authorization is required to remove products.",
        },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    let id = searchParams.get("id");

    if (!id || typeof id !== "string" || !id.trim()) {
      try {
        const body = await request.json();
        if (body && typeof body === "object") {
          id = body.id || body.sku || body.productId;
        }
      } catch {
        // body may be empty
      }
    }

    if (!id || typeof id !== "string" || !id.trim()) {
      return NextResponse.json(
        { success: false, error: "A valid Product ID or SKU is required." },
        { status: 400 }
      );
    }

    const cleanId = id.trim();
    const product = webCatalogStore.getProductByIdOrSku(cleanId, true);
    if (!product) {
      return NextResponse.json(
        {
          success: false,
          error: `Product '${cleanId}' was not found in the catalog.`,
        },
        { status: 404 }
      );
    }

    if (
      session.role !== "admin" &&
      product.sellerId !== (session.sellerId || session.id)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "You can only remove products from your own shop.",
        },
        { status: 403 }
      );
    }

    const removed = webCatalogStore.deleteProduct(cleanId, session.id);
    if (!removed) {
      return NextResponse.json(
        {
          success: false,
          error: `Product '${cleanId}' could not be deleted.`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: `Product "${product.name}" was successfully removed from the catalog.`,
        data: {
          id: product.id,
          sku: product.sku,
          name: product.name,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, private",
        },
      }
    );
  } catch (error) {
    return handleStoreError(error, "Failed to delete product");
  }
}
