import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as streamOrdersGet } from "../orders/stream/route";
import { AdminLiveOrderAlerts } from "@/components/admin/AdminLiveOrderAlerts";
import { useAdminAuthStore } from "@/store/adminAuthStore";
import { resolveDataDir } from "@/lib/data-dir";
import {
  ADMIN_SESSION_COOKIE,
  CUSTOMER_SESSION_COOKIE,
  getAdminPasswordFingerprint,
  seal,
} from "@/lib/session";

const TEST_SECRET =
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
process.env.SESSION_SECRET = TEST_SECRET;
process.env.ADMIN_PASSWORD = "AdminSecret2026!";

const DATA_DIR = resolveDataDir();
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

function createAdminRequest(signal?: AbortSignal): NextRequest {
  const origin = "http://localhost:3000";
  const token = seal({
    id: "admin-root",
    name: "Gorkhacart Admin",
    email: "admin@gorkhakart.np",
    role: "admin",
    pwdHash: getAdminPasswordFingerprint(),
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
  });

  return new NextRequest(new URL("/api/admin/orders/stream", origin), {
    method: "GET",
    headers: {
      origin,
      cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
    },
    signal,
  });
}

function createCustomerRequest(): NextRequest {
  const origin = "http://localhost:3000";
  const token = seal({
    id: "cust-123",
    name: "Customer User",
    email: "customer@gorkhakart.np",
    role: "customer",
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
  });

  return new NextRequest(new URL("/api/admin/orders/stream", origin), {
    method: "GET",
    headers: {
      origin,
      cookie: `${CUSTOMER_SESSION_COOKIE}=${token}`,
    },
  });
}

describe("Admin live order SSE stream & alert notifications", () => {
  let backupOrdersContent: string | null = null;

  beforeEach(() => {
    localStorage.clear();
    if (fs.existsSync(ORDERS_FILE)) {
      backupOrdersContent = fs.readFileSync(ORDERS_FILE, "utf-8");
    } else {
      backupOrdersContent = null;
    }
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(ORDERS_FILE, "[]", "utf-8");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    if (backupOrdersContent !== null) {
      fs.writeFileSync(ORDERS_FILE, backupOrdersContent, "utf-8");
    } else if (fs.existsSync(ORDERS_FILE)) {
      fs.unlinkSync(ORDERS_FILE);
    }
  });

  it("blocks unauthenticated and non-admin requests with HTTP 403", async () => {
    const guestRes = await streamOrdersGet(
      new NextRequest(new URL("http://localhost:3000/api/admin/orders/stream"))
    );
    expect(guestRes.status).toBe(403);

    const custRes = await streamOrdersGet(createCustomerRequest());
    expect(custRes.status).toBe(403);
  });

  it("streams initial snapshot and pushes new-orders events when orders arrive", async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const req = createAdminRequest(controller.signal);

    const res = await streamOrdersGet(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/event-stream");

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();

    const firstChunk = await reader.read();
    const firstText = decoder.decode(firstChunk.value);
    expect(firstText).toContain("event: snapshot");
    expect(firstText).toContain('"totalCount":0');

    // Simulate customer placing an order in orders.json
    fs.writeFileSync(
      ORDERS_FILE,
      JSON.stringify([
        {
          id: "ord-live-1",
          orderNumber: "GK-909001",
          customerId: "cust-1",
          customerName: "Sita Sharma",
          customerEmail: "sita@example.com",
          province: "Bagmati",
          city: "Kathmandu",
          status: "confirmed",
          totalNpr: 3450,
          subtotalNpr: 3350,
          shippingNpr: 100,
          taxNpr: 0,
          vatNpr: 0,
          exciseNpr: 0,
          paymentMethod: "COD",
          paymentStatus: "PENDING_COD_CONFIRMATION",
          shippingAddress: {
            fullName: "Sita Sharma",
            phone: "9841000000",
            province: "Bagmati",
            city: "Kathmandu",
            address: "Patan",
          },
          items: [],
          createdAt: "2026-12-03T15:00:00.000Z",
          updatedAt: "2026-12-03T15:00:00.000Z",
        },
      ]),
      "utf-8"
    );

    await vi.advanceTimersByTimeAsync(2100);
    const secondChunk = await reader.read();
    const secondText = decoder.decode(secondChunk.value);
    expect(secondText).toContain("event: new-orders");
    expect(secondText).toContain("GK-909001");
    expect(secondText).toContain("Sita Sharma");

    controller.abort();
    await reader.cancel().catch(() => {});
  });

  it("displays unread badge, live toast, browser Notification, and dispatches dashboard refresh on new-orders SSE", async () => {
    const listeners = new Map<string, Array<(event: MessageEvent) => void>>();
    const mockClose = vi.fn();
    const MockEventSource = vi.fn().mockImplementation(() => ({
      readyState: 1,
      addEventListener: (name: string, cb: (event: MessageEvent) => void) => {
        const list = listeners.get(name) || [];
        list.push(cb);
        listeners.set(name, list);
      },
      onerror: null,
      close: mockClose,
    }));

    const notifSpy = vi.fn().mockImplementation(() => ({
      close: vi.fn(),
      onclick: null,
    }));
    Object.defineProperty(notifSpy, "permission", {
      value: "granted",
      configurable: true,
    });

    vi.stubGlobal("EventSource", MockEventSource);
    vi.stubGlobal("Notification", notifSpy);

    const customEventSpy = vi.fn();
    window.addEventListener("gk:admin-new-orders", customEventSpy);

    useAdminAuthStore.setState({
      user: {
        id: "admin-1",
        name: "Store Admin",
        email: "admin@gorkhakart.np",
        role: "admin",
      },
      ready: true,
    });

    render(<AdminLiveOrderAlerts />);
    expect(MockEventSource).toHaveBeenCalledWith("/api/admin/orders/stream");

    act(() => {
      const snapshotHandlers = listeners.get("snapshot") || [];
      snapshotHandlers.forEach((cb) =>
        cb({ data: JSON.stringify({ orders: [] }) } as MessageEvent)
      );
    });

    expect(screen.queryByTestId("admin-unread-order-badge")).toBeNull();

    act(() => {
      const newOrderHandlers = listeners.get("new-orders") || [];
      newOrderHandlers.forEach((cb) =>
        cb({
          data: JSON.stringify({
            newOrders: [
              {
                id: "ord-2",
                orderNumber: "GK-777888",
                customerName: "Ram Thapa",
                city: "Pokhara",
                totalNpr: 2250,
                paymentMethod: "ESEWA",
                status: "pending_payment",
                createdAt: "2026-12-03T15:05:00.000Z",
              },
            ],
          }),
        } as MessageEvent)
      );
    });

    expect(screen.getByTestId("admin-unread-order-badge").textContent).toBe("1");
    expect(screen.getByTestId("admin-new-order-toast").textContent).toContain("GK-777888");
    expect(notifSpy).toHaveBeenCalledWith(
      "New Order #GK-777888",
      expect.objectContaining({
        body: expect.stringContaining("Ram Thapa"),
      })
    );
    expect(customEventSpy).toHaveBeenCalledTimes(1);

    // Open bell popover & mark read
    fireEvent.click(screen.getByRole("button", { name: /order notifications/i }));
    fireEvent.click(screen.getByRole("button", { name: /mark read/i }));
    expect(screen.queryByTestId("admin-unread-order-badge")).toBeNull();

    window.removeEventListener("gk:admin-new-orders", customEventSpy);
  });
});
