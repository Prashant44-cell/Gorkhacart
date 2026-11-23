import { NextRequest, NextResponse } from "next/server";
import { requireCustomerSession } from "@/lib/session";
import { getCustomerReturns, createReturnRequest } from "@/lib/customer-store";
import { getOrderById } from "@/app/api/orders/orders-store";
import { sanitizeText } from "@/lib/sanitize";

export async function GET(request: NextRequest) {
  try {
    const session = requireCustomerSession(request);
    if (!session) {
      return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
    }

    const returns = getCustomerReturns(session.id);
    return NextResponse.json({ success: true, returns }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (err) {
    return NextResponse.json({ error: "Failed to fetch return requests." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (request.headers.get("origin") !== request.nextUrl.origin) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const session = requireCustomerSession(request);
    if (!session) {
      return NextResponse.json({ error: "Customer sign-in required." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const { orderId, orderNumber, itemId, quantity, reason, customerNotes } = body;
    const targetOrderId = orderId || orderNumber;

    if (!targetOrderId || !itemId || !reason) {
      return NextResponse.json({ error: "Order ID, Item ID, and Return Reason are required." }, { status: 400 });
    }

    // 1. Strict ownership verification on order
    const order = getOrderById(targetOrderId);
    if (!order || order.customerId !== session.id) {
      return NextResponse.json({ error: "Order not found or unauthorized." }, { status: 404 });
    }

    // 2. Verification of item within order
    const item = order.items.find((i) => i.id === itemId || i.sku === itemId);
    if (!item) {
      return NextResponse.json({ error: "Item not found in specified order." }, { status: 404 });
    }

    const qty = Math.max(1, Math.min(item.quantity, Number(quantity) || 1));
    const refundAmount = (item.unitPriceNpr || item.unitPriceCents / 100) * qty;

    const returnRecord = createReturnRequest(session.id, {
      orderId: order.id,
      orderNumber: order.orderNumber,
      itemId: item.id,
      itemName: item.name,
      quantity: qty,
      reason,
      customerNotes: sanitizeText(customerNotes) || "",
      refundAmountNpr: refundAmount,
    });

    return NextResponse.json({
      success: true,
      message: "Return request submitted successfully. You will receive an update once parcel inspection begins.",
      returnRequest: returnRecord,
    }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: "Failed to submit return request." }, { status: 500 });
  }
}
