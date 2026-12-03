import { randomUUID } from "node:crypto";
import type {
  ProductRatingSummary,
  ProductReview,
  ProductReviewStatus,
  ReviewMediaRecord,
} from "@gorkhakart/shared";
import { sanitizeText } from "@/lib/sanitize";
import { getAllOrders } from "@/app/api/orders/orders-store";
import { readAtomicJsonArray, writeAtomicJsonArray } from "./storage";
import { MAX_REVIEW_MEDIA_COUNT, validateSafeMediaUrl } from "./validation";
import { recordAdminAuditLog } from "./audit";

const REVIEWS_FILE = "product_reviews.json";
const REVIEW_REPORTS_FILE = "review_reports.json";

export interface ReviewReportRecord {
  id: string;
  reviewId: string;
  reason: string;
  reporterKey: string;
  createdAt: string;
}

export function computeRatingSummary(reviews: ProductReview[]): ProductRatingSummary {
  const approved = reviews.filter((r) => !r.status || r.status === "APPROVED");
  const breakdown: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  if (approved.length === 0) {
    return {
      averageRating: null,
      reviewCount: 0,
      verifiedReviewCount: 0,
      breakdown,
    };
  }

  let totalScore = 0;
  let verifiedCount = 0;

  for (const rev of approved) {
    const clamped = Math.max(1, Math.min(5, Math.round(rev.rating))) as 1 | 2 | 3 | 4 | 5;
    breakdown[clamped] += 1;
    totalScore += clamped;
    if (rev.verifiedPurchase || rev.isVerifiedPurchase) {
      verifiedCount += 1;
    }
  }

  return {
    averageRating: Math.round((totalScore / approved.length) * 10) / 10,
    reviewCount: approved.length,
    verifiedReviewCount: verifiedCount,
    breakdown,
  };
}

export function listProductReviews(params: {
  productId: string;
  page?: number;
  pageSize?: number;
  rating?: number;
  sort?: "newest" | "highest" | "lowest";
  verifiedOnly?: boolean;
  includeModerated?: boolean;
}): {
  items: ProductReview[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: ProductRatingSummary;
} {
  const allForProduct = readAtomicJsonArray<ProductReview>(REVIEWS_FILE).filter(
    (r) => r.productId === params.productId
  );

  const summary = computeRatingSummary(allForProduct);

  let filtered = params.includeModerated
    ? [...allForProduct]
    : allForProduct.filter((r) => r.status === "APPROVED");

  if (params.rating && params.rating >= 1 && params.rating <= 5) {
    filtered = filtered.filter((r) => Math.round(r.rating) === Math.round(params.rating!));
  }
  if (params.verifiedOnly) {
    filtered = filtered.filter((r) => r.verifiedPurchase || r.isVerifiedPurchase);
  }

  const sort = params.sort || "newest";
  if (sort === "highest") {
    filtered.sort((a, b) => b.rating - a.rating || b.createdAt.localeCompare(a.createdAt));
  } else if (sort === "lowest") {
    filtered.sort((a, b) => a.rating - b.rating || b.createdAt.localeCompare(a.createdAt));
  } else {
    filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  const page = Math.max(1, params.page || 1);
  const pageSize = Math.max(1, Math.min(50, params.pageSize || 10));
  const start = (page - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize).map((r) => {
      const pub = { ...r };
      delete pub.customerId;
      return pub;
    }),
    total: filtered.length,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
    summary,
  };
}

export function listAllReviewsForAdmin(filter?: {
  status?: ProductReviewStatus | "ALL";
  productId?: string;
}): ProductReview[] {
  let reviews = readAtomicJsonArray<ProductReview>(REVIEWS_FILE);
  if (filter?.productId) {
    reviews = reviews.filter((r) => r.productId === filter.productId);
  }
  if (filter?.status && filter.status !== "ALL") {
    reviews = reviews.filter((r) => r.status === filter.status);
  }
  return reviews.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function checkDeliveredPurchaseForReview(params: {
  customerId: string;
  productId: string;
  productSkus: string[];
}): {
  eligible: boolean;
  orderId?: string;
  orderItemId?: string;
  district?: string;
  reason?: string;
} {
  const orders = getAllOrders().filter(
    (o) => o.customerId === params.customerId && o.status === "delivered"
  );
  if (orders.length === 0) {
    return {
      eligible: false,
      reason: "Reviews can only be submitted after your order has been delivered.",
    };
  }

  const normalizedSkus = new Set(params.productSkus.map((s) => s.trim().toLowerCase()).filter(Boolean));
  const reviews = readAtomicJsonArray<ProductReview>(REVIEWS_FILE);
  const reviewedOrderItemIds = new Set(reviews.map((r) => r.orderItemId).filter(Boolean));

  let alreadyReviewedFound = false;

  for (const order of orders) {
    for (const item of order.items || []) {
      const itemIdLower = String(item.id || "").trim().toLowerCase();
      const itemSkuLower = String(item.sku || "").trim().toLowerCase();
      const matchesProduct =
        itemIdLower === params.productId.toLowerCase() ||
        normalizedSkus.has(itemSkuLower) ||
        normalizedSkus.has(itemIdLower);
      if (!matchesProduct) continue;

      const uniqueOrderItemKey = `${order.id}:${item.id || item.sku}`;
      if (reviewedOrderItemIds.has(uniqueOrderItemKey) || reviewedOrderItemIds.has(item.id)) {
        alreadyReviewedFound = true;
        continue;
      }

      return {
        eligible: true,
        orderId: order.id,
        orderItemId: uniqueOrderItemKey,
        district: order.shippingAddress?.city || order.province || undefined,
      };
    }
  }

  return {
    eligible: false,
    reason: alreadyReviewedFound
      ? "You have already submitted a review for this delivered purchase."
      : "Only verified buyers with a delivered order containing this item can submit a review.",
  };
}

export function submitVerifiedReview(params: {
  customerId: string;
  authorName: string;
  productId: string;
  productSkus: string[];
  rating: unknown;
  title: unknown;
  body: unknown;
  media?: unknown;
}): { success: boolean; status?: number; review?: ProductReview; error?: string } {
  const eligibility = checkDeliveredPurchaseForReview({
    customerId: params.customerId,
    productId: params.productId,
    productSkus: params.productSkus,
  });

  if (!eligibility.eligible || !eligibility.orderId || !eligibility.orderItemId) {
    return {
      success: false,
      status: eligibility.reason?.includes("already submitted") ? 409 : 403,
      error: eligibility.reason || "Delivered order ownership is required to review this item.",
    };
  }

  const rating = Number(params.rating);
  if (!Number.isSafeInteger(rating) || rating < 1 || rating > 5) {
    return { success: false, status: 400, error: "Rating must be a whole integer between 1 and 5." };
  }

  const title = sanitizeText(params.title);
  const body = sanitizeText(params.body);
  if (title.length < 2 || title.length > 140) {
    return { success: false, status: 400, error: "Review title must be 2 to 140 characters." };
  }
  if (body.length < 5 || body.length > 2000) {
    return { success: false, status: 400, error: "Review details must be 5 to 2000 characters." };
  }

  const mediaRecords: ReviewMediaRecord[] = [];
  if (Array.isArray(params.media)) {
    if (params.media.length > MAX_REVIEW_MEDIA_COUNT) {
      return {
        success: false,
        status: 400,
        error: `Maximum ${MAX_REVIEW_MEDIA_COUNT} media attachments allowed per review.`,
      };
    }
    for (let i = 0; i < params.media.length; i++) {
      const m = params.media[i] as Record<string, unknown>;
      const check = validateSafeMediaUrl(m?.url);
      if (!check.valid || !check.url) {
        return { success: false, status: 400, error: check.error || "Invalid review media URL." };
      }
      const altText = sanitizeText(m?.altText) || `Customer review photo ${i + 1}`;
      mediaRecords.push({
        id: `rm-${randomUUID().slice(0, 8)}`,
        url: check.url,
        altText: altText.slice(0, 200),
        sortOrder: i,
        createdAt: new Date().toISOString(),
      });
    }
  }

  const now = new Date().toISOString();
  const created: ProductReview = {
    id: `rev-${randomUUID().slice(0, 12)}`,
    productId: params.productId,
    customerId: params.customerId,
    orderId: eligibility.orderId,
    orderItemId: eligibility.orderItemId,
    authorName: sanitizeText(params.authorName) || "Verified Shopper",
    verifiedPurchase: true,
    isVerifiedPurchase: true,
    rating,
    title,
    body,
    comment: body,
    district: eligibility.district,
    status: "APPROVED",
    reportCount: 0,
    media: mediaRecords,
    createdAt: now,
    updatedAt: now,
  };

  const existing = readAtomicJsonArray<ProductReview>(REVIEWS_FILE);
  writeAtomicJsonArray(REVIEWS_FILE, [created, ...existing]);

  const publicReview = { ...created };
  delete publicReview.customerId;
  return { success: true, status: 201, review: publicReview };
}

export function reportProductReview(params: {
  reviewId: string;
  reason: unknown;
  reporterKey: string;
}): { success: boolean; status?: number; error?: string } {
  const cleanReason = sanitizeText(params.reason);
  if (!cleanReason || cleanReason.length < 4 || cleanReason.length > 400) {
    return { success: false, status: 400, error: "Please provide a valid report reason (4-400 characters)." };
  }

  const reviews = readAtomicJsonArray<ProductReview>(REVIEWS_FILE);
  const idx = reviews.findIndex((r) => r.id === params.reviewId);
  if (idx === -1) {
    return { success: false, status: 404, error: "Review not found." };
  }

  const reports = readAtomicJsonArray<ReviewReportRecord>(REVIEW_REPORTS_FILE);
  if (reports.some((rep) => rep.reviewId === params.reviewId && rep.reporterKey === params.reporterKey)) {
    return { success: false, status: 409, error: "You have already reported this review." };
  }

  const nextReport: ReviewReportRecord = {
    id: `rep-${randomUUID().slice(0, 8)}`,
    reviewId: params.reviewId,
    reason: cleanReason,
    reporterKey: params.reporterKey,
    createdAt: new Date().toISOString(),
  };
  writeAtomicJsonArray(REVIEW_REPORTS_FILE, [nextReport, ...reports]);

  const count = (reviews[idx].reportCount || 0) + 1;
  reviews[idx] = {
    ...reviews[idx],
    reportCount: count,
    // Escalate heavily reported reviews into moderation queue
    status: count >= 3 && reviews[idx].status === "APPROVED" ? "PENDING" : reviews[idx].status,
    updatedAt: new Date().toISOString(),
  };
  writeAtomicJsonArray(REVIEWS_FILE, reviews);

  return { success: true, status: 201 };
}

export function moderateProductReview(params: {
  reviewId: string;
  status?: ProductReviewStatus;
  adminResponse?: unknown;
  actorId: string;
}): { success: boolean; review?: ProductReview; error?: string } {
  const reviews = readAtomicJsonArray<ProductReview>(REVIEWS_FILE);
  const idx = reviews.findIndex((r) => r.id === params.reviewId);
  if (idx === -1) {
    return { success: false, error: "Review not found." };
  }

  const allowedStatuses: ProductReviewStatus[] = ["PENDING", "APPROVED", "REJECTED", "HIDDEN"];
  const nextStatus = params.status;
  if (nextStatus && !allowedStatuses.includes(nextStatus)) {
    return { success: false, error: "Invalid review moderation status." };
  }

  const cleanResponse =
    params.adminResponse !== undefined ? sanitizeText(params.adminResponse).slice(0, 1000) : reviews[idx].adminResponse;

  reviews[idx] = {
    ...reviews[idx],
    ...(nextStatus ? { status: nextStatus } : {}),
    adminResponse: cleanResponse,
    updatedAt: new Date().toISOString(),
  };
  writeAtomicJsonArray(REVIEWS_FILE, reviews);

  recordAdminAuditLog({
    actorId: params.actorId,
    action: "moderate_review",
    entityType: "review",
    entityId: params.reviewId,
    summary: `Review moderated (status=${reviews[idx].status})`,
  });

  return { success: true, review: reviews[idx] };
}
