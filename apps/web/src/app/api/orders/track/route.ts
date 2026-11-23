import { NextRequest, NextResponse } from "next/server";
import { getOrderById } from "../orders-store";
import { requireCustomerSession } from "@/lib/session";

export async function GET(request: NextRequest) {
  const session = requireCustomerSession(request);
  if (!session) return NextResponse.json({ success: false, error: "Sign in to track your order." }, { status: 401 });

  const orderNumber = request.nextUrl.searchParams.get("orderNumber")?.trim();
  const phone = request.nextUrl.searchParams.get("phone")?.trim();
  if (!orderNumber || !phone) {
    return NextResponse.json({ success: false, error: "Order number and registered phone are required." }, { status: 400 });
  }

  const order = getOrderById(orderNumber);
  if (!order || order.customerId !== session.id || order.shippingAddress.phone !== phone) {
    return NextResponse.json({ success: false, error: "No matching order was found." }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: order });
}
