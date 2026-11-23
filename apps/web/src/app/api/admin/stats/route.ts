import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/session";

export async function GET(request: NextRequest) {
  if (!requireAdminSession(request)) {
    return NextResponse.json({ success: false, error: "Administrator access is required." }, { status: 403 });
  }
  return NextResponse.json({
    success: true,
    data: {
      totalSalesCents: 48500000,
      activeOrders: 14,
      totalCustomers: 1240,
      verifiedSellers: 86,
      topDistricts: ["Kathmandu", "Pokhara", "Lalitpur", "Biratnagar", "Chitwan"],
      paymentBreakdown: {
        cod: 58,
        esewa: 26,
        khalti: 12,
        card: 4,
      },
    },
  });
}
