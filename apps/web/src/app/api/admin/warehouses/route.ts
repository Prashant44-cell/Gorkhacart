import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { webCatalogStore } from "@/lib/catalog-store";
import { PersistenceError } from "@/lib/product-system/storage";
import {
  getVariantInventoryRecords,
  getVariantMovements,
  listWarehouses,
  saveWarehouse,
  upsertVariantWarehouseStock,
} from "@/lib/product-system/warehouses";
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
    const skuOrVariantId = searchParams.get("variantId") || searchParams.get("sku") || undefined;

    const warehouses = listWarehouses(true);
    const inventoryRecords = getVariantInventoryRecords(skuOrVariantId);
    const movements = getVariantMovements(skuOrVariantId);

    return NextResponse.json({
      success: true,
      data: {
        warehouses,
        inventoryRecords,
        movements,
      },
    });
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to load warehouses") },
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

    if (body.action === "set_variant_stock") {
      const sku = String(body.sku || "").trim();
      const variantId = String(body.variantId || sku).trim();
      const availableQuantity = Number(body.availableQuantity);
      const damagedQuantity =
        body.damagedQuantity !== undefined ? Number(body.damagedQuantity) : undefined;
      const reason = String(body.reason || "Admin warehouse stock update");

      if (!sku || !Number.isSafeInteger(availableQuantity) || availableQuantity < 0) {
        return NextResponse.json(
          { success: false, error: "Valid SKU and non-negative integer quantity are required." },
          { status: 400 }
        );
      }

      const res = upsertVariantWarehouseStock({
        variantId,
        sku,
        warehouseId: typeof body.warehouseId === "string" ? body.warehouseId : undefined,
        availableQuantity,
        damagedQuantity,
        reason,
        actorId: session.id,
      });

      if (!res.success || !res.record) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }

      // Sync variant aggregate stock in catalog store if present
      const allVariantRecords = getVariantInventoryRecords(sku);
      const totalAvailable = allVariantRecords.reduce((sum, r) => sum + r.availableQuantity, 0);
      webCatalogStore.updateProductVariant(variantId, { stock: totalAvailable }, session.id);

      return NextResponse.json({
        success: true,
        message: `Updated warehouse stock for ${res.record.sku} to ${res.record.availableQuantity}.`,
        data: res.record,
      });
    }

    const res = saveWarehouse(
      {
        id: typeof body.id === "string" ? body.id : undefined,
        code: String(body.code || ""),
        name: String(body.name || ""),
        district: String(body.district || ""),
        province: String(body.province || ""),
        address: String(body.address || ""),
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      },
      session.id
    );

    if (!res.success || !res.warehouse) {
      return NextResponse.json({ success: false, error: res.error }, { status: 400 });
    }

    return NextResponse.json(
      {
        success: true,
        message: `Warehouse '${res.warehouse.name}' saved.`,
        data: res.warehouse,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to update warehouse") },
      { status: 500 }
    );
  }
}
