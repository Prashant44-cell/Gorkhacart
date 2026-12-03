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

function denyNonAdmin(request: NextRequest) {
  const isCustomer = Boolean(getCustomerSession(request));
  return NextResponse.json(
    {
      success: false,
      error: "Administrator authorization is required.",
    },
    { status: isCustomer ? 403 : 401 }
  );
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = requireAdminSession(request);
    if (!session) return denyNonAdmin(request);

    const { id } = await params;
    const bundle = getPublicProductBundle(id, { includeInactive: true });
    if (!bundle) {
      return NextResponse.json(
        { success: false, error: `Product '${id}' not found.` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        ...bundle.product,
        variants: bundle.variants,
        offers: bundle.activeOffers,
        ratingSummary: bundle.ratingSummary,
        deliveryCare: bundle.deliveryCare,
      },
    });
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to load admin product") },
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
      return NextResponse.json({ success: false, error: "Invalid origin." }, { status: 403 });
    }
    const session = requireAdminSession(request);
    if (!session) return denyNonAdmin(request);

    const { id } = await params;
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ success: false, error: "Malformed JSON." }, { status: 400 });
    }

    const updated = webCatalogStore.updateProduct(id, body as never, session.id);
    if (!updated) {
      return NextResponse.json({ success: false, error: "Product not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Updated product "${updated.name}".`,
      data: updated,
    });
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    if (error instanceof CatalogValidationError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to update product") },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json({ success: false, error: "Invalid origin." }, { status: 403 });
    }
    const session = requireAdminSession(request);
    if (!session) return denyNonAdmin(request);

    const { id } = await params;
    const removed = webCatalogStore.deleteProduct(id, session.id);
    if (!removed) {
      return NextResponse.json({ success: false, error: "Product not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Product removed or archived cleanly.",
    });
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to remove product") },
      { status: 500 }
    );
  }
}
