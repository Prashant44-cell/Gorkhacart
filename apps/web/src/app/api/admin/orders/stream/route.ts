import fs from "node:fs";
import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/session";
import { resolveDataDir } from "@/lib/data-dir";
import {
  getAllOrders,
  type MarketplaceOrder,
} from "@/app/api/orders/orders-store";
import { extractOrderSummaryForWhatsApp } from "@/lib/whatsapp-message";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export interface AdminOrderAlertSummary {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  totalQuantity: number;
  items: Array<{ name: string; quantity: number }>;
  totalNpr: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

export function toOrderAlertSummary(order: MarketplaceOrder): AdminOrderAlertSummary {
  const details = extractOrderSummaryForWhatsApp(order);
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: details.customerName,
    phone: details.phone,
    city: order.city || order.shippingAddress?.city || "Nepal",
    address: details.address,
    totalQuantity: details.totalQuantity,
    items: details.items.map(({ name, quantity }) => ({ name, quantity })),
    totalNpr: details.totalNpr,
    paymentMethod: details.paymentMethod,
    status: order.status,
    createdAt: order.createdAt,
  };
}

export function isPendingFulfillmentStatus(status: string): boolean {
  return status === "pending_payment" || status === "confirmed";
}

function formatSseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function GET(request: NextRequest) {
  const session = requireSession(request, ["admin"]);
  if (!session) {
    return NextResponse.json(
      { success: false, error: "Administrator access is required." },
      { status: 403 }
    );
  }

  const encoder = new TextEncoder();
  let cleanupFn: (() => void) | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const seenIds = new Set<string>();

      const safeEnqueue = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };

      const readSortedOrders = (): MarketplaceOrder[] => {
        try {
          const all = getAllOrders();
          return [...all].sort((a, b) =>
            String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
          );
        } catch {
          return [];
        }
      };

      const initialOrders = readSortedOrders();
      for (const order of initialOrders) {
        seenIds.add(order.id || order.orderNumber);
      }

      const initialPendingCount = initialOrders.filter((o) =>
        isPendingFulfillmentStatus(o.status)
      ).length;

      safeEnqueue(
        formatSseEvent("snapshot", {
          totalCount: initialOrders.length,
          pendingCount: initialPendingCount,
          orders: initialOrders.slice(0, 20).map(toOrderAlertSummary),
          serverTime: new Date().toISOString(),
        })
      );

      let debounceTimer: ReturnType<typeof setTimeout> | null = null;

      const checkForNewOrders = () => {
        if (closed) return;
        const latestOrders = readSortedOrders();
        const unseen = latestOrders.filter((o) => !seenIds.has(o.id || o.orderNumber));
        if (unseen.length === 0) return;

        for (const o of unseen) {
          seenIds.add(o.id || o.orderNumber);
        }

        const pendingCount = latestOrders.filter((o) =>
          isPendingFulfillmentStatus(o.status)
        ).length;

        safeEnqueue(
          formatSseEvent("new-orders", {
            newOrders: unseen.map(toOrderAlertSummary),
            totalCount: latestOrders.length,
            pendingCount,
            serverTime: new Date().toISOString(),
          })
        );
      };

      const pollTimer = setInterval(checkForNewOrders, 2000);
      const heartbeatTimer = setInterval(() => {
        safeEnqueue(`: heartbeat ${Date.now()}\n\n`);
      }, 20000);

      let watcher: fs.FSWatcher | null = null;
      try {
        const dataDir = resolveDataDir();
        if (fs.existsSync(dataDir)) {
          watcher = fs.watch(dataDir, (_eventType, filename) => {
            if (!filename || filename === "orders.json") {
              if (debounceTimer) clearTimeout(debounceTimer);
              debounceTimer = setTimeout(checkForNewOrders, 150);
            }
          });
        }
      } catch {
        // Fallback polling interval covers filesystems where fs.watch is unavailable
      }

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(pollTimer);
        clearInterval(heartbeatTimer);
        if (debounceTimer) clearTimeout(debounceTimer);
        if (watcher) {
          try {
            watcher.close();
          } catch {
            // ignore watcher close error
          }
          watcher = null;
        }
        try {
          controller.close();
        } catch {
          // stream may already be closed
        }
      };

      cleanupFn = cleanup;
      request.signal.addEventListener("abort", cleanup, { once: true });
    },
    cancel() {
      cleanupFn?.();
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
