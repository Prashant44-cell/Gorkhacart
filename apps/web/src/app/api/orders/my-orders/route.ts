import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { getAllOrders, getOrderById } from "../orders-store";
import { requireCustomerSession } from "@/lib/session";

// ============================================================
// Gorkhacart — Customer Orders History & Detail Endpoint
// Strictly enforces customer ownership (IDOR defense)
// ============================================================

export async function GET(request: NextRequest) {
  try {
    const session = requireCustomerSession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Sign in with a customer account to view orders." },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const orderId = url.searchParams.get("orderId");

    // Single order detail lookup with strict ownership verification
    if (orderId) {
      const order = getOrderById(orderId);
      if (!order || order.customerId !== session.id) {
        return NextResponse.json(
          { success: false, error: "Order not found or unauthorized." },
          { status: 404 }
        );
      }
      return NextResponse.json({
        success: true,
        order,
        data: order,
      }, { headers: { "Cache-Control": "no-store, private" } });
    }

    // List lookup: strictly filtered to authenticated customerId
    const orders = getAllOrders().filter((order) => order.customerId === session.id);
    return NextResponse.json({
      success: true,
      data: orders,
      count: orders.length,
    }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to fetch customer orders") },
      { status: 500 }
    );
  }
}
