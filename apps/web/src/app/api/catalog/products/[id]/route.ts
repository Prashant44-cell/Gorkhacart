import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { CatalogValidationError, webCatalogStore } from "@/lib/catalog-store";
import { getPublicProductBundle } from "@/lib/product-system/presenter";
import { PersistenceError } from "@/lib/product-system/storage";
import {
  getCustomerSession,
  isAllowedSameOrigin,
  requireAdminSession,
} from "@/lib/session";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const requestedInactive = searchParams.get("includeInactive") === "true";

    if (requestedInactive && !requireAdminSession(request)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Administrator authorization is required to inspect inactive products.",
        },
        { status: 403 }
      );
    }

    const bundle = getPublicProductBundle(id, {
      includeInactive: requestedInactive,
    });

    if (!bundle) {
      return NextResponse.json(
        {
          success: false,
          error: `Product with identifier '${id}' not found.`,
        },
        {
          status: 404,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate, private",
          },
        }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          ...bundle.product,
          sellerShop: undefined,
          variants: bundle.variants,
          offers: bundle.activeOffers,
          ratingSummary: bundle.ratingSummary,
          reviews: bundle.reviews,
          reviewsTotal: bundle.reviewsTotal,
          deliveryCare: bundle.deliveryCare,
          relatedProducts: bundle.relatedProducts,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, private",
        },
      }
    );
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 503 }
      );
    }
    return NextResponse.json(
      {
        success: false,
        error: publicApiError(error, "Failed to retrieve product details"),
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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
          error: "Administrator authorization is required to update products.",
        },
        { status: isCustomer ? 403 : 401 }
      );
    }

    const { id } = await params;
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { success: false, error: "Malformed JSON payload." },
        { status: 400 }
      );
    }

    const updated = webCatalogStore.updateProduct(id, body as never, session.id);
    if (!updated) {
      return NextResponse.json(
        { success: false, error: `Product '${id}' not found.` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Updated "${updated.name}".`,
      data: updated,
    });
  } catch (error) {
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
      { success: false, error: publicApiError(error, "Failed to update product") },
      { status: 500 }
    );
  }
}
