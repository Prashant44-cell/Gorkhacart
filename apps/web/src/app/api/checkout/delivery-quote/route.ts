import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { calculateDeliveryQuote } from "@/lib/delivery-rates";
import { checkRateLimit } from "@/lib/rate-limit";
import { getCustomerSession, isAllowedSameOrigin } from "@/lib/session";
import { trackProductEvent } from "@/lib/product-system/events";

// ============================================================
// Gorkhacart — Authoritative Kathmandu-Centric Delivery Quotation Endpoint
// POST /api/checkout/delivery-quote
// ============================================================

export async function POST(request: NextRequest) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json(
        { success: false, error: "Invalid request origin." },
        { status: 403 }
      );
    }

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const customer = getCustomerSession(request);
    const rl = checkRateLimit(`delivery-quote:${customer?.id || ip}`, {
      windowMs: 60_000,
      max: 60,
    });
    if (!rl.success) {
      return NextResponse.json(
        { success: false, error: "Too many delivery quote requests. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { items, shippingAddress, paymentMethod, options } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please add items to your cart before requesting a delivery quote." },
        { status: 400 }
      );
    }

    if (items.length > 100 || items.some((item) => !item || typeof item !== "object")) {
      return NextResponse.json(
        { success: false, error: "The cart contains invalid or too many items." },
        { status: 400 }
      );
    }

    if (!shippingAddress || typeof shippingAddress !== "object") {
      return NextResponse.json(
        { success: false, error: "Delivery address details are required to calculate delivery fee." },
        { status: 400 }
      );
    }

    const quote = calculateDeliveryQuote(shippingAddress, items, {
      paymentMethod: typeof paymentMethod === "string" ? (paymentMethod as never) : "prepaid",
      packedWeightKg: Number(options?.packedWeightKg) > 0 ? Number(options.packedWeightKg) : undefined,
      fragile: Boolean(options?.fragile),
      insured: Boolean(options?.insured),
      oversized: Boolean(options?.oversized),
      hubToDoorRequested: Boolean(options?.hubToDoorRequested),
      persistQuote: true,
    });

    const firstProdId = String(
      items[0]?.productId || items[0]?.product?.id || items[0]?.id || items[0]?.sku || ""
    );
    if (firstProdId) {
      trackProductEvent({
        productId: firstProdId,
        variantId: typeof items[0]?.variantId === "string" ? items[0].variantId : null,
        customerId: customer?.id ?? null,
        sessionId: customer?.id || ip,
        eventType: "delivery_quote_requested",
        metadata: {
          supported: Boolean(quote.supported),
          province: String(shippingAddress.province || ""),
          district: String(shippingAddress.district || ""),
        },
      });
    }

    if (!quote.success) {
      return NextResponse.json(
        {
          success: false,
          supported: quote.supported,
          deliveryAvailability: quote.verificationPending
            ? "VERIFICATION_PENDING"
            : quote.accessStatus || "UNSUPPORTED",
          verificationPending: Boolean(quote.verificationPending),
          accessStatus: quote.accessStatus,
          error: quote.error,
          destinationSnapshot: quote.destinationSnapshot,
          dispatchLocationSnapshot: quote.dispatchLocationSnapshot,
        },
        { status: 422 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          ...quote,
          deliveryAvailability: quote.accessStatus || (quote.supported ? "AVAILABLE" : "UNAVAILABLE"),
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, private",
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to calculate delivery fee") },
      { status: 500 }
    );
  }
}
