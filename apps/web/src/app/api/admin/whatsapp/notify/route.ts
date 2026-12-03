import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { requireSession } from "@/lib/session";
import { sanitizeText } from "@/lib/sanitize";
import { getAllOrders, getOrderById } from "@/app/api/orders/orders-store";
import {
  dispatchWhatsAppOrderNotification,
  getAdminWhatsAppSettings,
  getWhatsAppDispatchLog,
} from "@/lib/admin-whatsapp-server";
import {
  buildWhatsAppWebUrl,
  formatOrderWhatsAppMessage,
  formatWhatsAppDisplayNumber,
  type WhatsAppOrderLike,
} from "@/lib/whatsapp-message";

// ============================================================
// GorkhaKart — Admin Fast WhatsApp Order Notification Dispatch API
// POST /api/admin/whatsapp/notify
// ============================================================

export const dynamic = "force-dynamic";

interface NotifyRequestBody {
  orderId?: string;
  eventType?: "new_order" | "status_transition" | "manual_fast_send" | "test";
  eventLabel?: string;
  targetNumber?: string;
  dedupeKey?: string;
  isTest?: boolean;
  recordManualLog?: boolean;
}

function buildSampleTestOrder(): WhatsAppOrderLike {
  const latestOrder = getAllOrders()[0];
  if (latestOrder) return latestOrder;

  return {
    id: "gk-sample-test",
    orderNumber: "GK-TEST01",
    customerName: "Sita Sharma (Sample)",
    phone: "9800000000",
    province: "Bagmati",
    city: "Kathmandu",
    shippingAddress: {
      fullName: "Sita Sharma (Sample)",
      phone: "9800000000",
      province: "Bagmati",
      city: "Kathmandu",
      ward: "10",
      address: "Baneshwor Chowk",
      landmark: "Near Everest Bank",
    },
    items: [
      {
        name: "Brass Tea Pot (Handcrafted)",
        quantity: 2,
        unitPriceNpr: 500,
        lineTotalNpr: 1000,
      },
    ],
    subtotalNpr: 1000,
    shippingNpr: 100,
    taxNpr: 0,
    totalNpr: 1100,
    paymentMethod: "COD",
    paymentStatus: "PENDING_COD_CONFIRMATION",
    status: "confirmed",
    createdAt: new Date().toISOString(),
  };
}

export async function POST(request: NextRequest) {
  try {
    const originHeader = request.headers.get("origin");
    if (originHeader && originHeader !== request.nextUrl.origin) {
      return NextResponse.json(
        { success: false, error: "Invalid request origin." },
        { status: 403 }
      );
    }

    const session = requireSession(request, ["admin"]);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Administrator access is required." },
        { status: 403 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as NotifyRequestBody;
    const isTest = Boolean(body.isTest);

    let order: WhatsAppOrderLike | undefined;
    if (body.orderId) {
      order = getOrderById(sanitizeText(body.orderId));
      if (!order) {
        return NextResponse.json(
          { success: false, error: "Order not found." },
          { status: 404 }
        );
      }
    } else if (isTest) {
      order = buildSampleTestOrder();
    } else {
      return NextResponse.json(
        { success: false, error: "orderId is required." },
        { status: 400 }
      );
    }

    const settings = getAdminWhatsAppSettings();
    const eventType = isTest
      ? "test"
      : body.eventType || "manual_fast_send";

    // Gate background SSE new-order auto-push by admin preference
    if (
      eventType === "new_order" &&
      (!settings.enabled || !settings.autoSendOnNewOrder || settings.provider === "manual_wa_me")
    ) {
      const target = body.targetNumber || settings.whatsappNumber;
      const messageText = formatOrderWhatsAppMessage(order, {
        eventLabel: sanitizeText(body.eventLabel || "New Order Placed"),
        includeBreakdown: settings.includeBreakdown,
      });
      const waMeUrl = target ? buildWhatsAppWebUrl(target, messageText) : "";
      return NextResponse.json(
        {
          success: true,
          result: {
            attempted: false,
            dispatched: false,
            mode: settings.provider,
            whatsappNumber: target,
            formattedNumber: formatWhatsAppDisplayNumber(target),
            messageText,
            waMeUrl,
          },
          logs: getWhatsAppDispatchLog(25),
        },
        { headers: { "Cache-Control": "no-store, private" } }
      );
    }

    const eventLabel = sanitizeText(
      body.eventLabel ||
        (isTest
          ? "Test Order Notification"
          : `Order Status: ${order.status || "confirmed"}`)
    );

    const result = await dispatchWhatsAppOrderNotification({
      order,
      eventType,
      eventLabel,
      targetNumber: body.targetNumber,
      dedupeKey: body.dedupeKey ? sanitizeText(body.dedupeKey) : undefined,
      ignoreEnabledGate: isTest || eventType === "manual_fast_send",
      recordManualLog:
        body.recordManualLog ?? (eventType === "manual_fast_send" || isTest),
    });

    if (!result.whatsappNumber) {
      return NextResponse.json(
        {
          success: false,
          error: result.error || "Configure a destination WhatsApp number first.",
          result,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        result,
        logs: getWhatsAppDispatchLog(25),
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: publicApiError(error, "Failed to dispatch WhatsApp notification"),
      },
      { status: 500 }
    );
  }
}
