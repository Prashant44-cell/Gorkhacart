import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  ALLOWED_PRODUCT_EVENT_TYPES,
  trackProductEvent,
} from "@/lib/product-system/events";
import { getCustomerSession, isAllowedSameOrigin } from "@/lib/session";
import type { ProductEventType } from "@gorkhakart/shared";

export async function POST(request: NextRequest) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json({ success: false, error: "Invalid origin." }, { status: 403 });
    }

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = checkRateLimit(`catalog-event:${ip}`, {
      windowMs: 60_000,
      max: 120,
    });
    if (!rl.success) {
      return NextResponse.json(
        { success: false, error: "Too many events submitted. Please try again later." },
        { status: 429 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ success: false, error: "Malformed JSON." }, { status: 400 });
    }

    const eventType = String(body.eventType || "") as ProductEventType;
    const productId = String(body.productId || "").trim();
    if (!productId || !ALLOWED_PRODUCT_EVENT_TYPES.has(eventType)) {
      return NextResponse.json(
        { success: false, error: "Valid productId and eventType are required." },
        { status: 400 }
      );
    }

    const customer = getCustomerSession(request);
    const saved = trackProductEvent({
      productId,
      variantId: typeof body.variantId === "string" ? body.variantId : null,
      customerId: customer?.id ?? null,
      sessionId: typeof body.sessionId === "string" ? body.sessionId : customer?.id || ip,
      eventType,
      campaignCode: typeof body.campaignCode === "string" ? body.campaignCode : null,
      metadata: body.metadata,
    });

    return NextResponse.json({
      success: true,
      data: saved,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to record event") },
      { status: 500 }
    );
  }
}
