import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { webCatalogStore } from "@/lib/catalog-store";
import { trackProductEvent } from "@/lib/product-system/events";
import {
  checkDeliveredPurchaseForReview,
  listProductReviews,
  submitVerifiedReview,
} from "@/lib/product-system/reviews";
import { PersistenceError } from "@/lib/product-system/storage";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  getAdminSession,
  getCustomerSession,
  isAllowedSameOrigin,
  requireCustomerSession,
} from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const product = webCatalogStore.getProductByIdOrSku(id, false);
    if (!product) {
      return NextResponse.json({ success: false, error: "Product not found." }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const pageSize = Math.max(1, Math.min(30, parseInt(searchParams.get("pageSize") || "6", 10) || 6));
    const ratingParam = searchParams.get("rating");
    const rating = ratingParam ? parseInt(ratingParam, 10) : undefined;
    const sortParam = searchParams.get("sort");
    const sort =
      sortParam === "highest" || sortParam === "lowest" ? sortParam : "newest";
    const verifiedOnly = searchParams.get("verifiedOnly") === "true";

    const reviewPage = listProductReviews({
      productId: product.id,
      page,
      pageSize,
      rating: rating && rating >= 1 && rating <= 5 ? rating : undefined,
      sort,
      verifiedOnly,
    });

    const customer = getCustomerSession(request);
    let eligibility: { eligible: boolean; reason?: string } | null = null;
    if (customer) {
      const productSkus = [
        product.sku,
        ...(product.variants || []).map((v) => v.sku),
        ...(product.variants || []).map((v) => v.id),
      ].filter(Boolean);
      const res = checkDeliveredPurchaseForReview({
        customerId: customer.id,
        productId: product.id,
        productSkus,
      });
      eligibility = { eligible: res.eligible, reason: res.reason };
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          ...reviewPage,
          customerEligibility: eligibility,
        },
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to load reviews") },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAllowedSameOrigin(request)) {
      return NextResponse.json({ success: false, error: "Invalid origin." }, { status: 403 });
    }

    const customer = requireCustomerSession(request);
    if (!customer) {
      const isAdmin = Boolean(getAdminSession(request));
      return NextResponse.json(
        {
          success: false,
          error: isAdmin
            ? "Administrators cannot submit customer storefront reviews."
            : "Please sign in with your customer account to submit a verified review.",
        },
        { status: isAdmin ? 403 : 401 }
      );
    }

    const rl = checkRateLimit(`review-submit:${customer.id}`, {
      windowMs: 60_000,
      max: 10,
    });
    if (!rl.success) {
      return NextResponse.json(
        { success: false, error: "Too many review requests. Please wait a minute." },
        { status: 429 }
      );
    }

    const { id } = await params;
    const product = webCatalogStore.getProductByIdOrSku(id, false);
    if (!product) {
      return NextResponse.json({ success: false, error: "Product not found." }, { status: 404 });
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ success: false, error: "Malformed JSON." }, { status: 400 });
    }

    const productSkus = [
      product.sku,
      ...(product.variants || []).map((v) => v.sku),
      ...(product.variants || []).map((v) => v.id),
    ].filter(Boolean);

    const result = submitVerifiedReview({
      customerId: customer.id,
      authorName: customer.name || "Verified Customer",
      productId: product.id,
      productSkus,
      rating: body.rating,
      title: body.title,
      body: body.body ?? body.comment,
      media: body.media,
    });

    if (!result.success || !result.review) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.status || 400 }
      );
    }

    trackProductEvent({
      productId: product.id,
      customerId: customer.id,
      sessionId: customer.id,
      eventType: "review_submitted",
      metadata: { rating: result.review.rating },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Verified review submitted cleanly.",
        data: result.review,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to submit review") },
      { status: 500 }
    );
  }
}
