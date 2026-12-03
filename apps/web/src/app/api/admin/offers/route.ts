import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { webCatalogStore } from "@/lib/catalog-store";
import { createAdminOffer, listOffers } from "@/lib/product-system/offers";
import { PersistenceError } from "@/lib/product-system/storage";
import {
  getCustomerSession,
  isAllowedSameOrigin,
  requireAdminSession,
} from "@/lib/session";

export const dynamic = "force-dynamic";

function denyNonAdmin(request: NextRequest) {
  return NextResponse.json(
    { success: false, error: "Administrator authorization is required." },
    { status: getCustomerSession(request) ? 403 : 401 }
  );
}

export async function GET(request: NextRequest) {
  try {
    const session = requireAdminSession(request);
    if (!session) return denyNonAdmin(request);

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId") || undefined;

    const offers = listOffers({ productId, activeOnly: false });
    return NextResponse.json({
      success: true,
      data: { offers },
    });
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to list offers") },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json({ success: false, error: "Invalid origin." }, { status: 403 });
    }
    const session = requireAdminSession(request);
    if (!session) return denyNonAdmin(request);

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ success: false, error: "Malformed JSON." }, { status: 400 });
    }

    const rawProductId = String(body.productId || "");
    const product = webCatalogStore.getProductByIdOrSku(rawProductId, true);
    if (!product) {
      return NextResponse.json(
        { success: false, error: "Target product not found for offer." },
        { status: 404 }
      );
    }

    const result = createAdminOffer({ ...body, productId: product.id }, session.id);
    if (!result.success || !result.offer) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json(
      {
        success: true,
        message: `Offer "${result.offer.title}" created.`,
        data: result.offer,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to create offer") },
      { status: 500 }
    );
  }
}
