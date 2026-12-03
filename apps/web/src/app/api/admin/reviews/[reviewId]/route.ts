import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { moderateProductReview } from "@/lib/product-system/reviews";
import { PersistenceError } from "@/lib/product-system/storage";
import {
  getCustomerSession,
  isAllowedSameOrigin,
  requireAdminSession,
} from "@/lib/session";
import type { ProductReviewStatus } from "@gorkhakart/shared";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json({ success: false, error: "Invalid origin." }, { status: 403 });
    }

    const session = requireAdminSession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Administrator authorization is required." },
        { status: getCustomerSession(request) ? 403 : 401 }
      );
    }

    const { reviewId } = await params;
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ success: false, error: "Malformed JSON." }, { status: 400 });
    }

    const statusRaw =
      typeof body.status === "string"
        ? (body.status.toUpperCase() as ProductReviewStatus)
        : undefined;

    const res = moderateProductReview({
      reviewId,
      status: statusRaw,
      adminResponse: body.adminResponse,
      actorId: session.id,
    });

    if (!res.success) {
      return NextResponse.json(
        { success: false, error: res.error },
        { status: res.error === "Review not found." ? 404 : 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Review moderation updated.",
      data: res.review,
    });
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to update review") },
      { status: 500 }
    );
  }
}
