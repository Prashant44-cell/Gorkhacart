import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import {
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder,
} from "../../orders/orders-store";
import { commitSoldStock, releaseCancelledStock } from "@gorkhakart/shared";
import { requireSession } from "@/lib/session";
import { webCatalogStore } from "@/lib/catalog-store";
import { updateOrderCashbackStatus } from "@/lib/product-system/offers";
import {
  commitVariantWarehouseStock,
  releaseVariantWarehouseStock,
} from "@/lib/product-system/warehouses";
import { trackProductEvent } from "@/lib/product-system/events";
import { recordAdminAuditLog } from "@/lib/product-system/audit";
import {
  dispatchWhatsAppOrderNotification,
  getAdminWhatsAppSettings,
  type WhatsAppDispatchResult,
} from "@/lib/admin-whatsapp-server";
import {
  buildWhatsAppWebUrl,
  formatOrderWhatsAppMessage,
  formatWhatsAppDisplayNumber,
} from "@/lib/whatsapp-message";

// ============================================================
// Gorkhacart — Admin Orders Management & Fulfilment Endpoint
// ============================================================

export async function GET(request: NextRequest) {
  try {
    const session = requireSession(request, ["admin"]);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Administrator access is required." },
        { status: 403 }
      );
    }
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status");
    const search = searchParams.get("search");

    let orders = getAllOrders();

    if (status && status !== "all") {
      orders = orders.filter((o) => o.status.toLowerCase() === status.toLowerCase());
    }

    if (search) {
      const q = search.toLowerCase();
      orders = orders.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          (o.shippingAddress as { fullName?: string; phone?: string } | undefined)?.fullName?.toLowerCase()?.includes(q) ||
          (o.shippingAddress as { fullName?: string; phone?: string } | undefined)?.phone?.includes(q)
      );
    }

    return NextResponse.json({
      success: true,
      data: orders,
      count: orders.length,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to fetch orders") },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const originHeader = request.headers.get("origin");
    if (originHeader && originHeader !== request.nextUrl.origin) {
      return NextResponse.json({ success: false, error: "Invalid request origin." }, { status: 403 });
    }

    const session = requireSession(request, ["admin"]);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Administrator access is required." },
        { status: 403 }
      );
    }
    const body = await request.json();
    const { orderId, status, trackingNumber, cancellationReason } = body;

    if (!orderId || !status) {
      return NextResponse.json(
        { success: false, error: "orderId and status are required." },
        { status: 400 }
      );
    }

    const existing = getOrderById(orderId);
    if (!existing) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }

    const updated = updateOrderStatus(orderId, status, trackingNumber);
    if (!updated) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid status transition: cannot change order status from '${existing.status}' to '${status}'.`,
        },
        { status: 400 }
      );
    }

    if (status === "cancelled" && updated.items) {
      for (const item of updated.items) {
        if (item.quantity) {
          if (item.sku) {
            releaseCancelledStock(
              item.sku,
              item.quantity,
              updated.orderNumber,
              cancellationReason || "Cancelled by Gorkhacart Administrator",
              session.id,
              "ADMIN"
            );
            releaseVariantWarehouseStock({
              variantId: item.variantId,
              sku: item.sku,
              quantity: item.quantity,
              orderNumber: updated.orderNumber,
              actorId: session.id,
              reason: cancellationReason,
            });
          }
          webCatalogStore.restoreStock(
            item.productId || item.id || item.sku,
            item.quantity,
            item.variantId || item.sku
          );
        }
      }
      if ((updated.cashbackAmountNpr ?? 0) > 0) {
        updateOrderCashbackStatus(updated.orderNumber, "REJECTED");
      }
    }

    if (status === "delivered" && updated.items) {
      for (const item of updated.items) {
        if (item.sku && item.quantity) {
          commitSoldStock(item.sku, item.quantity, updated.orderNumber, session.id);
          commitVariantWarehouseStock({
            variantId: item.variantId,
            sku: item.sku,
            quantity: item.quantity,
            orderNumber: updated.orderNumber,
            actorId: session.id,
          });
        }
        trackProductEvent({
          productId: item.productId || item.id,
          variantId: item.variantId ?? null,
          customerId: updated.customerId,
          sessionId: updated.customerId,
          eventType: "order_delivered",
          metadata: { orderNumber: updated.orderNumber },
        });
      }
      if ((updated.cashbackAmountNpr ?? 0) > 0) {
        updateOrderCashbackStatus(updated.orderNumber, "CREDITED");
      }
    }

    recordAdminAuditLog({
      actorId: session.id,
      action: "update_order_status",
      entityType: "order",
      entityId: updated.orderNumber,
      summary: `Order #${updated.orderNumber} transitioned to ${status}`,
    });

    let whatsapp: WhatsAppDispatchResult | null = null;
    try {
      const waSettings = getAdminWhatsAppSettings();
      if (waSettings.whatsappNumber) {
        const eventLabel = `Status changed: ${existing.status} -> ${status}`;
        if (waSettings.enabled && waSettings.autoSendOnTransition) {
          whatsapp = await dispatchWhatsAppOrderNotification({
            order: updated,
            eventType: "status_transition",
            eventLabel,
            dedupeKey: `transition:${updated.id}:${status}:${updated.updatedAt}`,
          });
        } else {
          const messageText = formatOrderWhatsAppMessage(updated, {
            eventLabel,
            includeBreakdown: waSettings.includeBreakdown,
          });
          whatsapp = {
            attempted: false,
            dispatched: false,
            mode: waSettings.provider,
            whatsappNumber: waSettings.whatsappNumber,
            formattedNumber: formatWhatsAppDisplayNumber(waSettings.whatsappNumber),
            messageText,
            waMeUrl: buildWhatsAppWebUrl(waSettings.whatsappNumber, messageText),
          };
        }
      }
    } catch {
      // Never block order status transition if WhatsApp notification fails
    }

    return NextResponse.json({
      success: true,
      data: updated,
      whatsapp,
      message: `Order #${updated.orderNumber} status updated to ${status}.`,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to update order") },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const originHeader = request.headers.get("origin");
    if (originHeader && originHeader !== request.nextUrl.origin) {
      return NextResponse.json({ success: false, error: "Invalid request origin." }, { status: 403 });
    }

    const session = requireSession(request, ["admin"]);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Administrator access is required." },
        { status: 403 }
      );
    }
    const searchParams = request.nextUrl.searchParams;
    const orderId = searchParams.get("orderId");

    if (!orderId) {
      return NextResponse.json({ success: false, error: "orderId is required." }, { status: 400 });
    }

    const removed = deleteOrder(orderId);
    if (!removed) {
      return NextResponse.json(
        { success: false, error: "Order not found or already deleted." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Order #${orderId} was successfully deleted.`,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to delete order") },
      { status: 500 }
    );
  }
}
