import { NextRequest, NextResponse } from "next/server";
import { requireCustomerSession } from "@/lib/session";
import {
  getCustomerWishlist,
  addToCustomerWishlist,
  removeFromCustomerWishlist,
} from "@/lib/customer-store";
import { webCatalogStore } from "@/lib/catalog-store";
import { sanitizeText } from "@/lib/sanitize";

export async function GET(request: NextRequest) {
  try {
    const session = requireCustomerSession(request);
    if (!session) {
      return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
    }

    const items = getCustomerWishlist(session.id);
    return NextResponse.json({ success: true, items }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (err) {
    return NextResponse.json({ error: "Failed to load wishlist." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (request.headers.get("origin") !== request.nextUrl.origin) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const session = requireCustomerSession(request);
    if (!session) {
      return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const productId = sanitizeText(body.productId);
    if (!productId) {
      return NextResponse.json({ error: "Product ID is required." }, { status: 400 });
    }

    // Server-side product existence validation
    const product = webCatalogStore.getProductByIdOrSku(productId);
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const item = addToCustomerWishlist(session.id, {
      productId: product.id,
      productTitle: product.name,
      productPrice: product.basePrice,
      productImage: product.images?.[0] || "/product-placeholder.svg",
      productCategory: product.category,
      inStock: (product.totalStock ?? 0) > 0,
    });

    return NextResponse.json({ success: true, item }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: "Failed to add to wishlist." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (request.headers.get("origin") !== request.nextUrl.origin) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const session = requireCustomerSession(request);
    if (!session) {
      return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
    }

    const url = new URL(request.url);
    const productId = url.searchParams.get("productId") || url.searchParams.get("id");
    if (!productId) {
      return NextResponse.json({ error: "Product ID parameter is required." }, { status: 400 });
    }

    const ok = removeFromCustomerWishlist(session.id, productId);
    return NextResponse.json({ success: ok, message: ok ? "Item removed from wishlist." : "Item not found in wishlist." });
  } catch (err) {
    return NextResponse.json({ error: "Failed to remove item from wishlist." }, { status: 500 });
  }
}
