import { NextRequest, NextResponse } from "next/server";
import { webCatalogStore } from "@/lib/catalog-store";
import { requireAdminSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  try {
    if (!requireAdminSession(request)) {
      return NextResponse.json({ success: false, error: "Administrator access is required." }, { status: 403 });
    }
    webCatalogStore.clearAllProducts();
    return NextResponse.json({
      success: true,
      message: "All items have been cleared from Gorkhacart marketplace.",
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to clear products" },
      { status: 500 }
    );
  }
}
