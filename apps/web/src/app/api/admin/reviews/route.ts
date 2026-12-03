import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { listAllReviewsForAdmin } from "@/lib/product-system/reviews";
import { PersistenceError } from "@/lib/product-system/storage";
import { getCustomerSession, requireAdminSession } from "@/lib/session";
import type { ProductReviewStatus } from "@gorkhakart/shared";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = requireAdminSession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Administrator authorization is required." },
        { status: getCustomerSession(request) ? 403 : 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const statusParam = (searchParams.get("status") || "ALL").toUpperCase() as
      | ProductReviewStatus
      | "ALL";
    const productId = searchParams.get("productId") || undefined;

    const reviews = listAllReviewsForAdmin({ status: statusParam, productId });
    return NextResponse.json({
      success: true,
      data: { reviews },
    });
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to list reviews") },
      { status: 500 }
    );
  }
}
