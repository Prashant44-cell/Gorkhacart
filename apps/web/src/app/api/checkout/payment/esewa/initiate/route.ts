import { NextRequest, NextResponse } from "next/server";
import { generateEsewaSignature, verifyEsewaCallback, ESEWA_CONFIG } from "@gorkhakart/shared";
import { getOrderById, updateOrderStatus, getAllOrders } from "@/app/api/orders/orders-store";
import { webCatalogStore } from "@/lib/catalog-store";
import { requireSession } from "@/lib/session";
import { publicApiError } from "@/lib/api-errors";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { resolveDataDir } from "@/lib/data-dir";

// ============================================================
// Gorkhacart — Authoritative eSewa EPAY v2 Integration
// Endpoints:
// POST /api/checkout/payment/esewa/initiate -> Generates verified HMAC payload for eSewa
// POST /api/checkout/payment/esewa/verify   -> Server-to-server signature validation & fulfillment
// ============================================================

const PROCESSED_PAYMENTS_FILE = path.join(resolveDataDir(), "payment_idempotency.json");

function getProcessedPayments(): Set<string> {
  try {
    if (fs.existsSync(PROCESSED_PAYMENTS_FILE)) {
      const list = JSON.parse(fs.readFileSync(PROCESSED_PAYMENTS_FILE, "utf-8"));
      return new Set(Array.isArray(list) ? list : []);
    }
  } catch {}
  return new Set();
}

function recordProcessedPayment(refId: string) {
  try {
    const dir = resolveDataDir();
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const set = getProcessedPayments();
    set.add(refId);
    fs.writeFileSync(PROCESSED_PAYMENTS_FILE, JSON.stringify(Array.from(set)), "utf-8");
  } catch {}
}

/**
 * 1. POST /api/checkout/payment/esewa/initiate
 * Customer initiates digital eSewa payment for an existing pending order.
 */
export async function POST(request: NextRequest) {
  try {
    const session = requireSession(request, ["customer"]);
    if (!session) {
      return NextResponse.json({ success: false, error: "Customer authentication required." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const { orderNumber } = body;

    if (!orderNumber || typeof orderNumber !== "string") {
      return NextResponse.json({ success: false, error: "Order number is required." }, { status: 400 });
    }

    const order = getOrderById(orderNumber);
    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }

    // Customer isolation: Ensure customer owns this order
    if (order.customerId !== session.id) {
      return NextResponse.json({ success: false, error: "Access denied." }, { status: 403 });
    }

    if (order.status !== "pending_payment") {
      return NextResponse.json(
        { success: false, error: `Order is already ${order.status}. Cannot re-initiate payment.` },
        { status: 400 }
      );
    }

    const totalAmount = Number(order.totalNpr);
    const transactionUuid = `${order.orderNumber}-${Date.now()}`;
    const productCode = ESEWA_CONFIG.merchantCode || "EPAYTEST";
    const secretKey = ESEWA_CONFIG.secretKey || "8gBm/:&EnhH.1/q"; // Standard eSewa test secret

    // Calculate official HMAC-SHA256 signature
    const signature = generateEsewaSignature(totalAmount, transactionUuid, productCode, secretKey);

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    const successUrl = `${siteUrl}/checkout/payment/esewa/callback?status=success`;
    const failureUrl = `${siteUrl}/checkout/payment/esewa/callback?status=failure`;

    // eSewa payment form action URL (UAT or Production)
    const esewaUrl = ESEWA_CONFIG.isUat
      ? "https://rc-epay.esewa.com.np/api/epay/main/v2/form"
      : "https://epay.esewa.com.np/api/epay/main/v2/form";

    return NextResponse.json({
      success: true,
      data: {
        paymentUrl: esewaUrl,
        params: {
          amount: totalAmount,
          tax_amount: 0,
          total_amount: totalAmount,
          transaction_uuid: transactionUuid,
          product_code: productCode,
          product_service_charge: 0,
          product_delivery_charge: 0,
          success_url: successUrl,
          failure_url: failureUrl,
          signed_field_names: "total_amount,transaction_uuid,product_code",
          signature,
        },
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to initiate eSewa payment.") },
      { status: 500 }
    );
  }
}
