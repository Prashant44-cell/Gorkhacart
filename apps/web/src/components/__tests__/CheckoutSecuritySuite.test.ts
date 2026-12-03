import { describe, it, expect, beforeEach, beforeAll, afterAll, vi } from "vitest";
import { POST as checkoutPost } from "@/app/api/checkout/orders/route";
import { PATCH as adminOrdersPatch } from "@/app/api/admin/orders/route";
import { webCatalogStore } from "@/lib/catalog-store";
import { saveDeliverySettings } from "@/lib/delivery-rates";
import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";
import { resolveDataDir } from "@/lib/data-dir";

const DATA_DIR = resolveDataDir();
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const SETTINGS_FILE = path.join(DATA_DIR, "delivery_settings.json");

// Mock customer session
vi.mock("@/lib/session", () => ({
  requireSession: (_req: any, roles: string[]) => {
    if (roles.includes("admin")) {
      return { id: "admin-1", email: "admin@gorkhakart.com", role: "admin" };
    }
    return { id: "cust-1", email: "customer@gorkhakart.np", role: "customer" };
  },
  requireAdminSession: () => ({ id: "admin-1", email: "admin@gorkhakart.com", role: "admin" }),
}));

function createCheckoutRequest(body: any): NextRequest {
  return new NextRequest("http://localhost:3000/api/checkout/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("Checkout Security, Delivery Quotation & Atomic Inventory Suite", () => {
  let prevSettingsRaw: string | null = null;
  let prevOrdersRaw: string | null = null;

  beforeAll(() => {
    try {
      if (fs.existsSync(SETTINGS_FILE)) prevSettingsRaw = fs.readFileSync(SETTINGS_FILE, "utf-8");
      if (fs.existsSync(ORDERS_FILE)) prevOrdersRaw = fs.readFileSync(ORDERS_FILE, "utf-8");
    } catch {}
  });

  afterAll(() => {
    try {
      if (prevSettingsRaw !== null) fs.writeFileSync(SETTINGS_FILE, prevSettingsRaw, "utf-8");
      if (prevOrdersRaw !== null) fs.writeFileSync(ORDERS_FILE, prevOrdersRaw, "utf-8");
    } catch {}
  });

  beforeEach(() => {
    webCatalogStore.clearAllProducts();
    try {
      if (fs.existsSync(ORDERS_FILE)) {
        fs.unlinkSync(ORDERS_FILE);
      }
    } catch { }

    // Seed authoritative delivery rates & hub for tests
    saveDeliverySettings(
      {
        dispatchLocation: {
          label: "Kathmandu Central Warehouse",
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
            id: "zone-valley",
            name: "Kathmandu Valley Express",
            province: "Bagmati",
            districts: ["Kathmandu", "Lalitpur", "Bhaktapur"],
            deliveryFeeNpr: 50,
            estimatedDeliveryDays: "1-2 days",
            minOrderForFreeDelivery: 500,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: "zone-pokhara",
            name: "Western Regional (Pokhara)",
            province: "Gandaki",
            districts: ["Kaski", "Pokhara"],
            deliveryFeeNpr: 100,
            estimatedDeliveryDays: "2-3 days",
            minOrderForFreeDelivery: null,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        auditLog: [],
        updatedAt: new Date().toISOString(),
      },
      "test-admin",
      "update_dispatch",
      "Configured test zones"
    );
  });

  it("calculates authoritative delivery quote based on recipient address and zone free delivery threshold", async () => {
    const product = webCatalogStore.addProduct({
      name: "Organic Honey",
      category: "Groceries & Gourmet",
      basePrice: 600,
      totalStock: 20,
    });

    // 1. Order >= Rs. 500 in Kathmandu (qualifies for free delivery threshold of Rs. 500)
    const req1 = createCheckoutRequest({
      items: [{ id: product.id, quantity: 1 }],
      fullName: "Ram Bahadur",
      phone: "9841000000",
      province: "Bagmati",
      city: "Kathmandu",
      district: "Kathmandu",
      address: "Baneshwor",
      paymentMethod: "cod",
    });

    const res1 = await checkoutPost(req1);
    const data1 = await res1.json();
    expect(res1.status).toBe(201);
    expect(data1.data.deliveryFee).toBe(0);
    expect(data1.data.total).toBe(600 + 10 + 0);

    // 2. Order in Pokhara (Gandaki province: base Rs. 100 + 4.5% fuel 4.5 + COD 25 min = 129.5)
    const req2 = createCheckoutRequest({
      items: [{ id: product.id, quantity: 1 }],
      fullName: "Sita Sharma",
      phone: "9841000001",
      province: "Gandaki",
      city: "Pokhara",
      district: "Pokhara",
      address: "Lakeside",
      paymentMethod: "cod",
    });

    const res2 = await checkoutPost(req2);
    const data2 = await res2.json();
    expect(res2.status).toBe(201);
    expect(data2.data.deliveryFee).toBe(129.5);
    expect(data2.data.total).toBe(600 + 10 + 129.5);

    // 3. Prepaid order in Pokhara (no COD charge: base 100 + 4.5% fuel = 104.5)
    const req3 = createCheckoutRequest({
      items: [{ id: product.id, quantity: 1 }],
      fullName: "Sita Sharma",
      phone: "9841000001",
      province: "Gandaki",
      city: "Pokhara",
      district: "Pokhara",
      address: "Lakeside",
      paymentMethod: "esewa",
    });

    const res3 = await checkoutPost(req3);
    const data3 = await res3.json();
    expect(res3.status).toBe(201);
    expect(data3.data.deliveryFee).toBe(104.5);
    expect(data3.data.total).toBe(600 + 10 + 104.5);
  });

  it("atomically deducts stock on order placement and rejects overselling with HTTP 400", async () => {
    const limitedItem = webCatalogStore.addProduct({
      name: "Exquisite Singing Bowl",
      category: "Handicrafts & Art",
      basePrice: 3000,
      totalStock: 2,
    });

    // Place order for 2 units (takes all remaining stock)
    const req1 = createCheckoutRequest({
      items: [{ id: limitedItem.id, quantity: 2 }],
      fullName: "Gopal Thapa",
      phone: "9841000002",
      province: "Gandaki",
      city: "Pokhara",
      district: "Pokhara",
      address: "Lakeside",
      paymentMethod: "cod",
    });

    const res1 = await checkoutPost(req1);
    expect(res1.status).toBe(201);
    expect(webCatalogStore.getProductByIdOrSku(limitedItem.id)?.totalStock).toBe(0);

    // Next order for 1 unit should fail with 400 Bad Request
    const req2 = createCheckoutRequest({
      items: [{ id: limitedItem.id, quantity: 1 }],
      fullName: "Bikash Gurung",
      phone: "9841000003",
      province: "Gandaki",
      city: "Pokhara",
      district: "Pokhara",
      address: "Mahendrapool",
      paymentMethod: "cod",
    });

    const res2 = await checkoutPost(req2);
    expect(res2.status).toBe(400);
    const data2 = await res2.json();
    expect(data2.success).toBe(false);
    expect(data2.error).toMatch(/exceeds available stock|Insufficient stock/i);
  });

  it("guards digital payments with pending_payment while COD is immediately confirmed", async () => {
    const product = webCatalogStore.addProduct({
      name: "Kathmandu Valley Coffee",
      category: "Groceries & Gourmet",
      basePrice: 450,
      totalStock: 30,
    });

    // Digital payment (eSewa)
    const reqDigital = createCheckoutRequest({
      items: [{ id: product.id, quantity: 1 }],
      fullName: "Anil Regmi",
      phone: "9841000004",
      province: "Bagmati",
      city: "Lalitpur",
      district: "Lalitpur",
      address: "Patan",
      paymentMethod: "esewa",
    });

    const resDigital = await checkoutPost(reqDigital);
    const dataDigital = await resDigital.json();
    expect(resDigital.status).toBe(201);
    expect(dataDigital.data.status).toBe("pending_payment");
    expect(dataDigital.data.paymentStatus).toBe("PENDING_PAYMENT");

    // COD payment
    const reqCod = createCheckoutRequest({
      items: [{ id: product.id, quantity: 1 }],
      fullName: "Anil Regmi",
      phone: "9841000004",
      province: "Bagmati",
      city: "Lalitpur",
      district: "Lalitpur",
      address: "Patan",
      paymentMethod: "cod",
    });

    const resCod = await checkoutPost(reqCod);
    const dataCod = await resCod.json();
    expect(resCod.status).toBe(201);
    expect(dataCod.data.status).toBe("confirmed");
    expect(dataCod.data.paymentStatus).toBe("PENDING_COD_CONFIRMATION");
  });

  it("persists authoritative MarketplaceOrder shape with full financial and tax snapshots", async () => {
    const product = webCatalogStore.addProduct({
      name: "Handmade Dhaka Scarf",
      category: "Fashion & Handicrafts",
      basePrice: 850,
      totalStock: 15,
      sku: "GK-FAS-DHAKA1",
    });

    const req = createCheckoutRequest({
      items: [{ id: product.id, quantity: 2 }],
      fullName: "Prashant Joshi",
      phone: "9801234567",
      province: "Bagmati",
      city: "Kathmandu",
      district: "Kathmandu",
      address: "Thamel Marg 12",
      paymentMethod: "cod",
    });

    const res = await checkoutPost(req);
    expect(res.status).toBe(201);

    const savedOrdersRaw = fs.readFileSync(ORDERS_FILE, "utf-8");
    const savedOrders = JSON.parse(savedOrdersRaw);
    expect(savedOrders.length).toBeGreaterThan(0);

    const order = savedOrders[0];
    expect(order.shippingAddress).toBeDefined();
    expect(order.shippingAddress.fullName).toBe("Prashant Joshi");
    expect(order.shippingAddress.phone).toBe("9801234567");
    expect(order.shippingAddress.address).toBe("Thamel Marg 12");

    expect(typeof order.totalCents).toBe("number");
    expect(typeof order.totalNpr).toBe("number");
    expect(typeof order.taxCents).toBe("number");
    expect(typeof order.vatNpr).toBe("number");

    expect(order.items.length).toBe(1);
    const item = order.items[0];
    expect(item.sku).toBe("GK-FAS-DHAKA1");
    expect(item.category).toBe("Fashion & Handicrafts");
    expect(item.unitPriceCents).toBe(85000);
    expect(item.taxSnapshot).toBeDefined();
    expect(order.deliveryQuoteSnapshot).toBeDefined();
    expect(order.deliveryQuoteSnapshot.zoneName).toBe("Kathmandu Valley Express");
    expect(order.deliveryQuoteSnapshot.roadDistanceKm).toBe(12);

    // Rate change isolation: even if admin updates Zone 1 rate later, existing order keeps original quote
    const beforeFee = order.deliveryQuoteSnapshot.deliveryFeeNpr;
    saveDeliverySettings(
      {
        dispatchLocation: {
          label: "Kathmandu Central Warehouse",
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
            id: "zone-valley",
            name: "Kathmandu Valley Express",
            province: "Bagmati",
            districts: ["Kathmandu", "Lalitpur", "Bhaktapur"],
            deliveryFeeNpr: 999,
            estimatedDeliveryDays: "1-2 days",
            minOrderForFreeDelivery: null,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        auditLog: [],
        updatedAt: new Date().toISOString(),
      },
      "admin",
      "update_zone",
      "Rate bumped after order placed"
    );
    const persistedAgain = JSON.parse(fs.readFileSync(ORDERS_FILE, "utf-8"));
    expect(persistedAgain[0].deliveryQuoteSnapshot.deliveryFeeNpr).toBe(beforeFee);
    expect(persistedAgain[0].shippingNpr).toBe(beforeFee);
  });

  it("restores catalog stock when an order is cancelled by administrator", async () => {
    const product = webCatalogStore.addProduct({
      name: "Brass Diya",
      category: "Handicrafts & Art",
      basePrice: 500,
      totalStock: 10,
    });

    // 1. Place order for 4 units
    const checkoutReq = createCheckoutRequest({
      items: [{ id: product.id, quantity: 4 }],
      fullName: "Deepak Shrestha",
      phone: "9841112233",
      province: "Bagmati",
      city: "Kathmandu",
      district: "Kathmandu",
      address: "Koteshwor",
      paymentMethod: "cod",
    });

    const checkoutRes = await checkoutPost(checkoutReq);
    expect(checkoutRes.status).toBe(201);
    const checkoutData = await checkoutRes.json();
    const orderNumber = checkoutData.data.orderId;

    expect(webCatalogStore.getProductByIdOrSku(product.id)?.totalStock).toBe(6);

    // Read order to obtain its internal UUID
    const savedOrders = JSON.parse(fs.readFileSync(ORDERS_FILE, "utf-8"));
    const createdOrder = savedOrders.find((o: any) => o.orderNumber === orderNumber);
    expect(createdOrder).toBeDefined();

    // 2. Admin cancels order
    const cancelReq = new NextRequest("http://localhost:3000/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: createdOrder.id,
        status: "cancelled",
        cancellationReason: "Customer requested cancellation before dispatch",
      }),
    });

    const cancelRes = await adminOrdersPatch(cancelReq);
    expect(cancelRes.status).toBe(200);

    // 3. Stock should be restored back from 6 to 10
    expect(webCatalogStore.getProductByIdOrSku(product.id)?.totalStock).toBe(10);
  });
});
