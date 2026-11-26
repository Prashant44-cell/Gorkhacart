import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { getAllOrders, getOrderById, updateOrderStatus, deleteOrder } from "../../orders/orders-store";
import { commitSoldStock, releaseCancelledStock } from "@gorkhakart/shared";
import { requireSession } from "@/lib/session";
import { webCatalogStore } from "@/lib/catalog-store";

// ============================================================
// Gorkhacart — Admin Orders Management & Fulfilment Endpoint
// ============================================================

export async function GET(request: NextRequest) {
  try {
    const session = requireSession(request, ["admin"]);
    if (!session) {
      return NextResponse.json({ success: false, error: "Administrator access is required." }, { status: 403 });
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
          (o.shippingAddress as any)?.fullName?.toLowerCase()?.includes(q) ||
          (o.shippingAddress as any)?.phone?.includes(q)
      );
    }

    return NextResponse.json({
      success: true,
      data: orders,
      count: orders.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to fetch orders") },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = requireSession(request, ["admin"]);
    if (!session) {
      return NextResponse.json({ success: false, error: "Administrator access is required." }, { status: 403 });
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
      return NextResponse.json(
        { success: false, error: "Order not found." },
        { status: 404 }
      );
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

    // If order was cancelled, release stock back to available inventory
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
          }
          webCatalogStore.restoreStock(item.sku || item.id, item.quantity);
        }
      }
    }

    if (status === "delivered" && updated.items) {
      for (const item of updated.items) {
        if (item.sku && item.quantity) commitSoldStock(item.sku, item.quantity, updated.orderNumber, session.id);
      }
    }

    return NextResponse.json({
      success: true,
      data: updated,
      message: `Order #${updated.orderNumber} status updated to ${status}.`,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to update order") },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = requireSession(request, ["admin"]);
    if (!session) {
      return NextResponse.json({ success: false, error: "Administrator access is required." }, { status: 403 });
    }
    const searchParams = request.nextUrl.searchParams;
    const orderId = searchParams.get("orderId");

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: "orderId is required." },
        { status: 400 }
      );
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
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to delete order") },
      { status: 500 }
    );
  }
}
