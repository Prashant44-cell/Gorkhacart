import { NextRequest, NextResponse } from "next/server";
import { calculateDeliveryQuote } from "@/lib/delivery-rates";

// ============================================================
// Gorkhacart — Authoritative Delivery Quotation Endpoint
// POST /api/checkout/delivery-quote
// ============================================================

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { items, shippingAddress } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please add items to your cart before requesting a delivery quote." },
        { status: 400 }
      );
    }

    if (!shippingAddress || typeof shippingAddress !== "object") {
      return NextResponse.json(
        { success: false, error: "Delivery address details are required to calculate delivery fee." },
        { status: 400 }
      );
    }

    const quote = calculateDeliveryQuote(shippingAddress, items);

    if (!quote.success) {
      return NextResponse.json(
        {
          success: false,
          supported: quote.supported,
          error: quote.error,
          destinationSnapshot: quote.destinationSnapshot,
        },
        { status: 422 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: quote,
      },
      {
        headers: {
          "Cache-Control": "no-store, private",
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to calculate delivery fee" },
      { status: 500 }
    );
  }
}
