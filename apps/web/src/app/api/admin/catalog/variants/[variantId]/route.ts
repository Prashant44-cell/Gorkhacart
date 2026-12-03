import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { CatalogValidationError, webCatalogStore } from "@/lib/catalog-store";
import { PersistenceError } from "@/lib/product-system/storage";
import {
  getCustomerSession,
  isAllowedSameOrigin,
  requireAdminSession,
} from "@/lib/session";

function denyNonAdmin(request: NextRequest) {
  return NextResponse.json(
    { success: false, error: "Administrator authorization is required." },
    { status: getCustomerSession(request) ? 403 : 401 }
  );
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ variantId: string }> }
) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json({ success: false, error: "Invalid origin." }, { status: 403 });
    }
    const session = requireAdminSession(request);
    if (!session) return denyNonAdmin(request);

    const { variantId } = await params;
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ success: false, error: "Malformed JSON." }, { status: 400 });
    }

    const updated = webCatalogStore.updateProductVariant(variantId, body, session.id);
    if (!updated) {
      return NextResponse.json({ success: false, error: "Variant not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Updated variant "${updated.sku}".`,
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
      { success: false, error: publicApiError(error, "Failed to update variant") },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ variantId: string }> }
) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json({ success: false, error: "Invalid origin." }, { status: 403 });
    }
    const session = requireAdminSession(request);
    if (!session) return denyNonAdmin(request);

    const { variantId } = await params;
    const res = webCatalogStore.deleteProductVariant(variantId, session.id);
    if (!res.deleted) {
      return NextResponse.json({ success: false, error: res.error || "Variant not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      archived: Boolean(res.archived),
      message: res.archived
        ? "Variant archived because it is referenced by historical orders."
        : "Variant deleted successfully.",
    });
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to delete variant") },
      { status: 500 }
    );
  }
}
