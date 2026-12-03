import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { adjustInventoryManual } from "@gorkhakart/shared";
import {
  getCustomerSession,
  isAllowedSameOrigin,
  requireAdminSession,
} from "@/lib/session";
import { webCatalogStore } from "@/lib/catalog-store";
import {
  getVariantInventoryRecords,
  upsertVariantWarehouseStock,
} from "@/lib/product-system/warehouses";
import { recordAdminAuditLog } from "@/lib/product-system/audit";

export async function POST(request: NextRequest) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json({ success: false, error: "Invalid origin." }, { status: 403 });
    }

    const session = requireAdminSession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Administrator access is required." },
        { status: getCustomerSession(request) ? 403 : 403 }
      );
    }

    const body = await request.json();
    const { sku, variantId, warehouseId, quantityDelta, reason } = body;

    if (!sku || quantityDelta === undefined || !reason) {
      return NextResponse.json(
        { success: false, error: "sku, quantityDelta, and a valid audit reason are required." },
        { status: 400 }
      );
    }

    const delta = Number(quantityDelta);
    if (!Number.isSafeInteger(delta) || delta === 0) {
      return NextResponse.json(
        { success: false, error: "quantityDelta must be a non-zero whole number." },
        { status: 400 }
      );
    }

    const result = adjustInventoryManual(sku, delta, reason, session.id, "ADMIN");
    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    // Sync warehouse inventory records if tracked or requested
    const existingWh = getVariantInventoryRecords(variantId || sku);
    if (existingWh.length > 0 || warehouseId) {
      const targetWh = existingWh.find((r) => !warehouseId || r.warehouseId === warehouseId);
      const nextAvail = Math.max(0, (targetWh?.availableQuantity ?? 0) + delta);
      upsertVariantWarehouseStock({
        variantId: variantId || targetWh?.variantId || sku,
        sku,
        warehouseId: warehouseId || targetWh?.warehouseId,
        availableQuantity: nextAvail,
        reason,
        actorId: session.id,
      });
    }

    // Keep disk catalog & variants in sync
    if (delta > 0) {
      webCatalogStore.restoreStock(sku, delta, variantId);
    } else {
      webCatalogStore.deductStock(sku, Math.abs(delta), variantId);
    }

    recordAdminAuditLog({
      actorId: session.id,
      action: "adjust_inventory",
      entityType: "inventory",
      entityId: String(variantId || sku),
      summary: `Adjusted ${sku} by ${delta > 0 ? `+${delta}` : delta}: ${reason}`,
    });

    return NextResponse.json({
      success: true,
      data: {
        balance: result.balance,
        movement: result.movement,
      },
      message: `Inventory for SKU ${sku} adjusted by ${delta > 0 ? `+${delta}` : delta} units.`,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to adjust inventory") },
      { status: 500 }
    );
  }
}
