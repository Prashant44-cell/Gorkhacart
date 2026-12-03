import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { CatalogValidationError, webCatalogStore } from "@/lib/catalog-store";
import { PersistenceError } from "@/lib/product-system/storage";
import { upsertVariantWarehouseStock } from "@/lib/product-system/warehouses";
import {
  getCustomerSession,
  isAllowedSameOrigin,
  requireAdminSession,
} from "@/lib/session";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json({ success: false, error: "Invalid origin." }, { status: 403 });
    }
    const session = requireAdminSession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Administrator authorization is required." },
        { status: getCustomerSession(request) ? 403 : 401 }
      );
    }

    const { id } = await params;
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ success: false, error: "Malformed JSON." }, { status: 400 });
    }

    const variant = webCatalogStore.addProductVariant(id, body, session.id);

    if (typeof body.warehouseId === "string" && body.warehouseId.trim()) {
      upsertVariantWarehouseStock({
        variantId: variant.id,
        sku: variant.sku,
        warehouseId: body.warehouseId.trim(),
        availableQuantity: variant.stock,
        reason: `Initial warehouse allocation for ${variant.sku}`,
        actorId: session.id,
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: `Added variant "${variant.name}" (${variant.sku}).`,
        data: variant,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    if (error instanceof CatalogValidationError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to create variant") },
      { status: 500 }
    );
  }
}
