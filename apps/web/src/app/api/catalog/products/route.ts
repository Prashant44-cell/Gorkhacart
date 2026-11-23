import { NextRequest, NextResponse } from "next/server";
import { webCatalogStore } from "@/lib/catalog-store";
import { CATEGORIES } from "@/lib/categories";
import { requireAdminSession } from "@/lib/session";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") || "").toLowerCase().trim();
    const categorySlug = searchParams.get("category") || "";
    const sellerId = searchParams.get("sellerId") || "";
    const tag = searchParams.get("tag") || "";
    const minPrice = searchParams.get("minPrice") ? parseFloat(searchParams.get("minPrice")!) : undefined;
    const maxPrice = searchParams.get("maxPrice") ? parseFloat(searchParams.get("maxPrice")!) : undefined;
    const sort = searchParams.get("sort") || "relevance";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const pageSize = parseInt(searchParams.get("pageSize") || "50", 10);
    const includeInactive = searchParams.get("includeInactive") === "true";

    // If category slug is provided, map to full category name if possible
    let categoryName = categorySlug;
    if (categorySlug) {
      const activeCats = webCatalogStore.getActiveCategories();
      const found = activeCats.find(c => c.slug === categorySlug);
      if (found) {
        categoryName = found.name;
      } else {
        const foundCat = CATEGORIES.find(c => c.slug === categorySlug);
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
      includeInactive,
    });

    if (tag === "made-in-nepal") {
      allItems = allItems.filter(p => p.madeInNepal !== false);
    }

    const total = allItems.length;
    const startIndex = (page - 1) * pageSize;
    const paginatedItems = allItems.slice(startIndex, startIndex + pageSize);

    return NextResponse.json(
      {
        success: true,
        data: {
          items: paginatedItems.map(({ sellerShop, ...product }) => product),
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
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to retrieve products",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = requireAdminSession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Authentication required. Only administrators can list products." },
        { status: 401 }
      );
    }
    const sellerId = session.sellerId || session.id;
    const sellerName = "Gorkhacart";

    const body = await request.json();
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
      madeInNepal,
    } = body;

    if (typeof name !== "string" || !name.trim() || name.length > 200 || !Number.isFinite(Number(basePrice)) || Number(basePrice) <= 0 || !Number.isSafeInteger(Number(totalStock)) || Number(totalStock) < 0) {
      return NextResponse.json(
        { success: false, error: "A product name, positive price and non-negative whole stock count are required." },
        { status: 400 }
      );
    }

    const newProduct = webCatalogStore.addProduct({
      name,
      description,
      basePrice: Number(basePrice),
      category,
      subcategory,
      brand,
      sku,
      totalStock: Number(totalStock),
      images: Array.isArray(images) && images.length > 0 ? images : undefined,
      specs,
      sellerId,
      sellerShop: session ? {
        id: sellerId,
        name: sellerName,
        ownerName: sellerName,
        email: "",
        phone: "",
        city: "Nepal",
        panNumber: "Registered",
        category: category || "General Merchandise",
        rating: 4.9,
        verified: true,
      } : undefined,
      madeInNepal: madeInNepal !== undefined ? Boolean(madeInNepal) : true,
    });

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
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to add product" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = requireAdminSession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Administrator authorization is required to remove products." },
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
        // body may not be JSON or may be empty
      }
    }

    if (!id || typeof id !== "string" || !id.trim()) {
      return NextResponse.json(
        { success: false, error: "A valid Product ID or SKU is required." },
        { status: 400 }
      );
    }

    const cleanId = id.trim();

    // Check product existence (allowing inactive search in case already archived)
    const product = webCatalogStore.getProductByIdOrSku(cleanId, true);
    if (!product) {
      return NextResponse.json(
        { success: false, error: `Product '${cleanId}' was not found in the catalog.` },
        { status: 404 }
      );
    }

    // Role check: Seller can only remove their own product; admin can remove any
    if (session.role !== "admin" && product.sellerId !== (session.sellerId || session.id)) {
      return NextResponse.json(
        { success: false, error: "You can only remove products from your own shop." },
        { status: 403 }
      );
    }

    const removed = webCatalogStore.deleteProduct(cleanId);
    if (!removed) {
      return NextResponse.json(
        { success: false, error: `Product '${cleanId}' could not be deleted.` },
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
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to delete product" },
      { status: 500 }
    );
  }
}
