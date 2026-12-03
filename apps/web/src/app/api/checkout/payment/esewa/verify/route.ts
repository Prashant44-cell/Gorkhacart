import { NextRequest, NextResponse } from "next/server";
import { verifyEsewaCallback, ESEWA_CONFIG, commitSoldStock } from "@gorkhakart/shared";
import { getOrderById, getAllOrders } from "@/app/api/orders/orders-store";
import { requireSession } from "@/lib/session";
import { publicApiError } from "@/lib/api-errors";
import { updateOrderCashbackStatus } from "@/lib/product-system/offers";
import { commitVariantWarehouseStock } from "@/lib/product-system/warehouses";
import fs from "fs";
import path from "path";
import { resolveDataDir } from "@/lib/data-dir";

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

export async function POST(request: NextRequest) {
  try {
    const originHeader = request.headers.get("origin");
    if (originHeader && originHeader !== request.nextUrl.origin) {
      return NextResponse.json({ success: false, error: "Invalid request origin." }, { status: 403 });
    }

    const session = requireSession(request, ["customer"]);
    if (!session) {
      return NextResponse.json({ success: false, error: "Authentication required." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const { encodedData } = body;

    if (!encodedData || typeof encodedData !== "string") {
      return NextResponse.json(
        { success: false, error: "Encoded payment callback payload is required." },
        { status: 400 }
      );
    }

    const secretKey = ESEWA_CONFIG.secretKey || "8gBm/:&EnhH.1/q";
    const verification = verifyEsewaCallback(encodedData, secretKey);

    if (!verification.isValid || !verification.decoded) {
      return NextResponse.json(
        { success: false, error: "Digital signature verification failed. Untrusted payment payload." },
        { status: 400 }
      );
    }

    const { transaction_uuid, total_amount, status, ref_id } = verification.decoded;

    if (status !== "COMPLETE") {
      return NextResponse.json(
        { success: false, error: `eSewa reported payment status as ${status}` },
        { status: 400 }
      );
    }

    const orderNumber = transaction_uuid.replace(/-\d+$/, "");
    const order = getOrderById(orderNumber);

    if (!order) {
      return NextResponse.json({ success: false, error: "Referenced order not found." }, { status: 404 });
    }

    if (order.customerId !== session.id) {
      return NextResponse.json({ success: false, error: "Unauthorized access to order." }, { status: 403 });
    }

    const idempotencyKey = `esewa-${ref_id || transaction_uuid}`;
    const processed = getProcessedPayments();
    if (processed.has(idempotencyKey) || order.paymentStatus === "PAID") {
      return NextResponse.json({
        success: true,
        message: "Payment already verified and credited.",
        data: { orderNumber: order.orderNumber, status: order.status },
      });
    }

    const parsedAmount = parseFloat(total_amount.replace(/,/g, ""));
    if (Math.abs(parsedAmount - Number(order.totalNpr)) > 0.01) {
      return NextResponse.json(
        { success: false, error: "Payment amount does not match authoritative order total." },
        { status: 400 }
      );
    }

    order.status = "confirmed";
    order.paymentStatus = "PAID";
    order.updatedAt = new Date().toISOString();

    if ((order.cashbackAmountNpr ?? 0) > 0) {
      order.cashbackStatus = "VERIFIED";
      updateOrderCashbackStatus(order.orderNumber, "VERIFIED", ref_id);
    }

    if (order.items && Array.isArray(order.items)) {
      for (const item of order.items) {
        if (item.sku && item.quantity) {
          commitSoldStock(item.sku, item.quantity, order.orderNumber, session.id);
          commitVariantWarehouseStock({
            variantId: item.variantId,
            sku: item.sku,
            quantity: item.quantity,
            orderNumber: order.orderNumber,
            actorId: session.id,
          });
        }
      }
    }

    recordProcessedPayment(idempotencyKey);

    const all = getAllOrders();
    const idx = all.findIndex((o) => o.id === order.id || o.orderNumber === order.orderNumber);
    if (idx !== -1) {
      all[idx] = order;
      const file = path.join(resolveDataDir(), "orders.json");
      fs.writeFileSync(file, JSON.stringify(all, null, 2), "utf-8");
    }

    return NextResponse.json({
      success: true,
      message: "Payment successfully verified. Order confirmed.",
      data: {
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        cashbackStatus: order.cashbackStatus,
        transactionRef: ref_id,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Payment verification failed.") },
      { status: 500 }
    );
  }
}
