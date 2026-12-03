import fs from "node:fs";
import path from "node:path";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as settingsGet, PUT as settingsPut } from "../whatsapp/settings/route";
import { POST as notifyPost } from "../whatsapp/notify/route";
import { PATCH as ordersPatch } from "../orders/route";
import { POST as checkoutOrdersPost } from "../../checkout/orders/route";
import { AdminWhatsAppPanel } from "@/components/admin/AdminWhatsAppPanel";
import {
  buildWhatsAppWebUrl,
  formatOrderWhatsAppMessage,
  normalizeWhatsAppNumber,
} from "@/lib/whatsapp-message";
import {
  DEFAULT_ADMIN_WHATSAPP_NUMBER,
  getAdminWhatsAppSettings,
} from "@/lib/admin-whatsapp-server";
import { webCatalogStore } from "@/lib/catalog-store";
import { saveDeliverySettings } from "@/lib/delivery-rates";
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
const WA_SETTINGS_FILE = path.join(DATA_DIR, "admin-whatsapp-settings.json");
const WA_LOG_FILE = path.join(DATA_DIR, "admin-whatsapp-log.json");
const DELIVERY_SETTINGS_FILE = path.join(DATA_DIR, "delivery_settings.json");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");

function createAdminCookie(): string {
  const token = seal({
    id: "admin-root",
    name: "Gorkhacart Admin",
    email: "admin@gorkhakart.np",
    role: "admin",
    pwdHash: getAdminPasswordFingerprint(),
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
  });
  return `${ADMIN_SESSION_COOKIE}=${token}`;
}

function createCustomerCookie(): string {
  const token = seal({
    id: "cust-123",
    name: "Customer User",
    email: "customer@gorkhakart.np",
    role: "customer",
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
  });
  return `${CUSTOMER_SESSION_COOKIE}=${token}`;
}

function adminRequest(
  pathname: string,
  method: "GET" | "PUT" | "POST" | "PATCH",
  body?: unknown,
  originOverride?: string
): NextRequest {
  const origin = "http://localhost:3000";
  const headers: Record<string, string> = {
    cookie: createAdminCookie(),
  };
  if (method !== "GET") {
    headers["origin"] = originOverride ?? origin;
    headers["content-type"] = "application/json";
  }
  return new NextRequest(new URL(pathname, origin), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("Admin WhatsApp order & transition notifications", () => {
  const backups = new Map<string, string | null>();
  const trackedFiles = [ORDERS_FILE, WA_SETTINGS_FILE, WA_LOG_FILE, DELIVERY_SETTINGS_FILE, PRODUCTS_FILE];

  beforeEach(() => {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    for (const file of trackedFiles) {
      backups.set(file, fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null);
      if (fs.existsSync(file)) fs.unlinkSync(file);
    }
    fs.writeFileSync(
      ORDERS_FILE,
      JSON.stringify([
        {
          id: "ord-wa-1",
          orderNumber: "GK-555111",
          customerId: "cust-1",
          customerName: "Sita Gurung",
          customerEmail: "sita@example.com",
          province: "Gandaki",
          city: "Pokhara",
          status: "confirmed",
          totalNpr: 2600,
          subtotalNpr: 2500,
          shippingNpr: 100,
          taxNpr: 0,
          vatNpr: 0,
          exciseNpr: 0,
          paymentMethod: "COD",
          paymentStatus: "PENDING_COD_CONFIRMATION",
          shippingAddress: {
            fullName: "Sita Gurung",
            phone: "9841223344",
            province: "Gandaki",
            district: "Kaski",
            city: "Pokhara",
            ward: "6",
            address: "Lakeside Street 3",
            landmark: "Near Phewa Lake",
          },
          items: [
            {
              id: "item-1",
              sku: "SKU-POT-01",
              name: "Brass Tea Pot",
              category: "Utensils",
              sellerId: "shop-1",
              quantity: 2,
              unitPriceNpr: 1000,
              unitPriceCents: 100000,
              lineGrossNpr: 2000,
              lineVatNpr: 0,
              lineExciseNpr: 0,
              lineTotalNpr: 2000,
            },
            {
              id: "item-2",
              sku: "SKU-CUP-01",
              name: "Copper Cup",
              category: "Utensils",
              sellerId: "shop-1",
              quantity: 1,
              unitPriceNpr: 500,
              unitPriceCents: 50000,
              lineGrossNpr: 500,
              lineVatNpr: 0,
              lineExciseNpr: 0,
              lineTotalNpr: 500,
            },
          ],
          createdAt: "2026-12-03T10:00:00.000Z",
          updatedAt: "2026-12-03T10:00:00.000Z",
        },
      ]),
      "utf8"
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    for (const file of trackedFiles) {
      const prev = backups.get(file);
      if (prev !== null && prev !== undefined) {
        fs.writeFileSync(file, prev, "utf8");
      } else if (fs.existsSync(file)) {
        fs.unlinkSync(file);
      }
    }
  });

  it("normalizes +977982-8303038 as the default automatic admin WhatsApp number and formats order details", () => {
    expect(DEFAULT_ADMIN_WHATSAPP_NUMBER).toBe("9779828303038");
    expect(normalizeWhatsAppNumber("+977982-8303038")).toBe("9779828303038");
    const defaults = getAdminWhatsAppSettings();
    expect(defaults.enabled).toBe(true);
    expect(defaults.whatsappNumber).toBe("9779828303038");
    expect(defaults.autoSendOnNewOrder).toBe(true);

    expect(normalizeWhatsAppNumber("9801234567")).toBe("9779801234567");
    expect(normalizeWhatsAppNumber("09801234567")).toBe("9779801234567");
    expect(normalizeWhatsAppNumber("+977 980-123-4567")).toBe("9779801234567");
    expect(normalizeWhatsAppNumber("123")).toBe("");

    const orders = JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8"));
    const message = formatOrderWhatsAppMessage(orders[0], {
      eventLabel: "New Order Placed",
      includeBreakdown: true,
    });

    expect(message).toContain("#GK-555111");
    expect(message).toContain("Name: Sita Gurung");
    expect(message).toContain("Phone: 9841223344");
    expect(message).toContain("Address: Lakeside Street 3, Ward 6, Pokhara, Kaski, Gandaki");
    expect(message).toContain("Brass Tea Pot | Qty: 2");
    expect(message).toContain("Total Quantity: 3");
    expect(message).toContain("Total Amount: Rs. 2,600");

    const url = buildWhatsAppWebUrl("9801234567", message);
    expect(url.startsWith("https://wa.me/9779801234567?text=")).toBe(true);
    expect(decodeURIComponent(url.split("?text=")[1])).toBe(message);
  });

  it("enforces admin auth, CSRF origin, secret masking, and webhook SSRF checks", async () => {
    const guestRes = await settingsGet(
      new NextRequest(new URL("http://localhost:3000/api/admin/whatsapp/settings"))
    );
    expect(guestRes.status).toBe(403);

    const custRes = await settingsGet(
      new NextRequest(new URL("http://localhost:3000/api/admin/whatsapp/settings"), {
        headers: { cookie: createCustomerCookie() },
      })
    );
    expect(custRes.status).toBe(403);

    const badOriginRes = await settingsPut(
      adminRequest(
        "/api/admin/whatsapp/settings",
        "PUT",
        { enabled: true, whatsappNumber: "9801234567" },
        "https://evil.example"
      )
    );
    expect(badOriginRes.status).toBe(403);

    const ssrfRes = await settingsPut(
      adminRequest("/api/admin/whatsapp/settings", "PUT", {
        enabled: true,
        provider: "webhook",
        whatsappNumber: "9801234567",
        webhookUrl: "http://127.0.0.1:8080/hook",
      })
    );
    expect(ssrfRes.status).toBe(400);

    const privateIpRes = await settingsPut(
      adminRequest("/api/admin/whatsapp/settings", "PUT", {
        enabled: true,
        provider: "webhook",
        whatsappNumber: "9801234567",
        webhookUrl: "https://169.254.169.254/latest/meta-data",
      })
    );
    expect(privateIpRes.status).toBe(400);

    const saveMetaRes = await settingsPut(
      adminRequest("/api/admin/whatsapp/settings", "PUT", {
        enabled: true,
        provider: "meta_cloud_api",
        whatsappNumber: "9801234567",
        metaPhoneNumberId: "1234567890",
        metaAccessToken: "super-secret-meta-token",
      })
    );
    expect(saveMetaRes.status).toBe(200);
    const savedBody = await saveMetaRes.json();
    expect(savedBody.data.hasMetaAccessToken).toBe(true);
    expect(JSON.stringify(savedBody)).not.toContain("super-secret-meta-token");
  });

  it("gates disabled auto new_order alerts without hitting external endpoints", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const saveRes = await settingsPut(
      adminRequest("/api/admin/whatsapp/settings", "PUT", {
        enabled: false,
        provider: "webhook",
        whatsappNumber: "9801234567",
        webhookUrl: "https://hooks.example.com/whatsapp",
        autoSendOnNewOrder: true,
      })
    );
    expect(saveRes.status).toBe(200);

    const notifyRes = await notifyPost(
      adminRequest("/api/admin/whatsapp/notify", "POST", {
        orderId: "ord-wa-1",
        eventType: "new_order",
        eventLabel: "New Order Placed",
      })
    );
    expect(notifyRes.status).toBe(200);
    const json = await notifyRes.json();
    expect(json.result.dispatched).toBe(false);
    expect(json.result.attempted).toBe(false);
    expect(json.result.waMeUrl).toContain("https://wa.me/9779801234567?text=");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("auto-dispatches WhatsApp notification on admin order status transition", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchSpy);

    const saveRes = await settingsPut(
      adminRequest("/api/admin/whatsapp/settings", "PUT", {
        enabled: true,
        provider: "webhook",
        whatsappNumber: "9801234567",
        webhookUrl: "https://hooks.example.com/gorkhakart-wa",
        webhookSecret: "hook-secret-123",
        autoSendOnTransition: true,
      })
    );
    expect(saveRes.status).toBe(200);

    const patchRes = await ordersPatch(
      adminRequest("/api/admin/orders", "PATCH", {
        orderId: "ord-wa-1",
        status: "shipped",
      })
    );
    expect(patchRes.status).toBe(200);
    const patchJson = await patchRes.json();
    expect(patchJson.data.status).toBe("shipped");
    expect(patchJson.whatsapp.dispatched).toBe(true);
    expect(patchJson.whatsapp.waMeUrl).toContain("https://wa.me/9779801234567?text=");

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchSpy.mock.calls[0];
    expect(calledUrl).toBe("https://hooks.example.com/gorkhakart-wa");
    expect(calledInit.headers.Authorization).toBe("Bearer hook-secret-123");
    const sentPayload = JSON.parse(calledInit.body);
    expect(sentPayload.event).toBe("status_transition");
    expect(sentPayload.order.name).toBe("Sita Gurung");
    expect(sentPayload.order.totalQuantity).toBe(3);
    expect(sentPayload.message).toContain("Status changed: confirmed -> shipped");
  });

  it("renders AdminWhatsAppPanel options and message preview cleanly", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              enabled: false,
              provider: "manual_wa_me",
              whatsappNumber: "9779801234567",
              formattedNumber: "+9779801234567",
              autoSendOnNewOrder: true,
              autoSendOnTransition: true,
              autoOpenWaMeOnTransition: false,
              includeBreakdown: true,
              metaPhoneNumberId: "",
              hasMetaAccessToken: false,
              metaTemplateName: "",
              metaTemplateLang: "en",
              twilioAccountSid: "",
              hasTwilioAuthToken: false,
              twilioFromNumber: "",
              webhookUrl: "",
              hasWebhookSecret: false,
              updatedAt: "2026-12-03T00:00:00.000Z",
            },
            logs: [],
          }),
          { status: 200 }
        )
      )
    );

    render(<AdminWhatsAppPanel />);

    await waitFor(() => {
      expect(screen.getByTestId("admin-whatsapp-panel")).toBeTruthy();
    });
    expect(screen.getByText(/Instant WhatsApp Web \/ App \(wa\.me\)/i)).toBeTruthy();
    expect(screen.getByText(/Meta WhatsApp Cloud API/i)).toBeTruthy();
    expect(screen.getByText(/Twilio WhatsApp API/i)).toBeTruthy();
    expect(screen.getByText(/Webhook \/ Relay/i)).toBeTruthy();
    expect(screen.getByText(/Message Format Preview/i)).toBeTruthy();
  });

  it("automatically triggers WhatsApp dispatch to +9779828303038 when a customer places an order", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchSpy);

    const saveRes = await settingsPut(
      adminRequest("/api/admin/whatsapp/settings", "PUT", {
        enabled: true,
        provider: "webhook",
        whatsappNumber: "+977982-8303038",
        webhookUrl: "https://hooks.example.com/checkout-order-wa",
        autoSendOnNewOrder: true,
      })
    );
    expect(saveRes.status).toBe(200);

    saveDeliverySettings(
      {
        dispatchLocation: {
          label: "Kathmandu Hub",
          province: "Bagmati",
          district: "Kathmandu",
          municipality: "Kathmandu Metro",
          ward: "1",
          toleStreet: "New Baneshwor",
          phone: "9800000000",
          isConfigured: true,
          updatedAt: new Date().toISOString(),
        },
        zones: [
          {
            id: "zone-ktm",
            name: "Kathmandu Valley",
            province: "Bagmati",
            districts: ["Kathmandu"],
            deliveryFeeNpr: 50,
            estimatedDeliveryDays: "1-2 days",
            minOrderForFreeDelivery: 500,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        auditLog: [],
        updatedAt: new Date().toISOString(),
      },
      "admin-root",
      "update_dispatch",
      "Configure delivery zone for order WhatsApp test"
    );

    const product = webCatalogStore.addProduct({
      name: "Copper Kettle",
      category: "Utensils",
      basePrice: 1200,
      totalStock: 10,
    });

    const checkoutReq = new NextRequest("http://localhost:3000/api/checkout/orders", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
        cookie: createCustomerCookie(),
      },
      body: JSON.stringify({
        items: [{ id: product.id, quantity: 2 }],
        fullName: "Hari Adhikari",
        phone: "9841556677",
        province: "Bagmati",
        city: "Kathmandu",
        district: "Kathmandu",
        address: "Putalisadak",
        paymentMethod: "cod",
      }),
    });

    const checkoutRes = await checkoutOrdersPost(checkoutReq);
    expect(checkoutRes.status).toBe(201);
    const checkoutJson = await checkoutRes.json();
    expect(checkoutJson.success).toBe(true);
    // Customer checkout response must never leak admin WhatsApp destination
    expect(JSON.stringify(checkoutJson)).not.toContain("9779828303038");

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("https://hooks.example.com/checkout-order-wa");
    const body = JSON.parse(init.body);
    expect(body.event).toBe("new_order");
    expect(body.whatsappNumber).toBe("+9779828303038");
    expect(body.order.name).toBe("Hari Adhikari");
    expect(body.order.totalQuantity).toBe(2);
    expect(body.message).toContain("Name: Hari Adhikari");
    expect(body.message).toContain("Total Quantity: 2");
  });
});
