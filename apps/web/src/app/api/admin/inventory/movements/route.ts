import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { getInventoryMovements, getAllInventoryBalances } from "@gorkhakart/shared";
import { requireAdminSession } from "@/lib/session";

// ============================================================
// Gorkhacart — Admin Inventory Movements Ledger & Audit Endpoint
// ============================================================

export async function GET(request: NextRequest) {
  try {
    if (!requireAdminSession(request)) {
      return NextResponse.json({ success: false, error: "Administrator access is required." }, { status: 403 });
    }
    const searchParams = request.nextUrl.searchParams;
    const sku = searchParams.get("sku") || undefined;
    const sellerId = searchParams.get("sellerId") || undefined;
    const changeType = (searchParams.get("changeType") as any) || undefined;

    const movements = getInventoryMovements({ sku, sellerId, changeType, limit: 100 });
    const balances = getAllInventoryBalances();

    return NextResponse.json({
      success: true,
      data: {
        movements,
        balances,
        totalTrackedSkus: balances.length,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to fetch inventory movements") },
      { status: 500 }
    );
  }
}
