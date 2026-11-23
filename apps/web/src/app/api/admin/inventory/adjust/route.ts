import { NextRequest, NextResponse } from "next/server";
import { adjustInventoryManual } from "@gorkhakart/shared";
import { requireAdminSession } from "@/lib/session";
import { webCatalogStore } from "@/lib/catalog-store";

// ============================================================
// Gorkhacart — Admin Manual Inventory Adjustment Endpoint
//
// Requires mandatory audit reason, records who/what/when/why
// and keeps disk catalog in sync.
// ============================================================

export async function POST(request: NextRequest) {
  try {
    const session = requireAdminSession(request);
    if (!session) {
      return NextResponse.json({ success: false, error: "Administrator access is required." }, { status: 403 });
    }
    const body = await request.json();
    const { sku, quantityDelta, reason } = body;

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

    const result = adjustInventoryManual(
      sku,
      delta,
      reason,
      session.id,
      "ADMIN"
    );

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      );
    }

    // Keep catalog storage in sync with manual adjustments
    if (delta > 0) {
      webCatalogStore.restoreStock(sku, delta);
    } else {
      webCatalogStore.deductStock(sku, Math.abs(delta));
    }

    return NextResponse.json({
      success: true,
      data: {
        balance: result.balance,
        movement: result.movement,
      },
      message: `Inventory for SKU ${sku} adjusted by ${delta > 0 ? `+${delta}` : delta} units.`,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to adjust inventory" },
      { status: 500 }
    );
  }
}
