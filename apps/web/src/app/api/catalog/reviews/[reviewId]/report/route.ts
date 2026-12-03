import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { reportProductReview } from "@/lib/product-system/reviews";
import { PersistenceError } from "@/lib/product-system/storage";
import { checkRateLimit } from "@/lib/rate-limit";
import { getCustomerSession, isAllowedSameOrigin } from "@/lib/session";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json({ success: false, error: "Invalid origin." }, { status: 403 });
    }

    const customer = getCustomerSession(request);
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const reporterKey = customer?.id || `ip:${ip}`;

    const rl = checkRateLimit(`review-report:${reporterKey}`, {
      windowMs: 60_000,
      max: 15,
    });
    if (!rl.success) {
      return NextResponse.json(
        { success: false, error: "Too many report requests. Please try again shortly." },
        { status: 429 }
      );
    }

    const { reviewId } = await params;
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ success: false, error: "Malformed JSON." }, { status: 400 });
    }

    const result = reportProductReview({
      reviewId,
      reason: body.reason,
      reporterKey,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Thank you. This review has been flagged for moderation review.",
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to report review") },
      { status: 500 }
    );
  }
}
