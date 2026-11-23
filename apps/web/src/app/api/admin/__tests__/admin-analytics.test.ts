import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { GET as analyticsGet } from "../analytics/route";
import { PATCH as ordersPatch, GET as ordersGet } from "../orders/route";
import { resolveDataDir } from "@/lib/data-dir";
import { seal, ADMIN_SESSION_COOKIE, CUSTOMER_SESSION_COOKIE, getAdminPasswordFingerprint } from "@/lib/session";
import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";

const DATA_DIR = resolveDataDir();
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

const TEST_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
process.env.SESSION_SECRET = TEST_SECRET;
process.env.ADMIN_PASSWORD = "AdminSecret2026!";

function createAdminRequest(url: string, method = "GET", body?: any): NextRequest {
  const origin = "http://localhost:3000";
  const token = seal({
    id: "admin-root",
    name: "Gorkhacart Admin",
    email: "admin@gorkhakart.np",
    role: "admin",
    pwdHash: getAdminPasswordFingerprint(),
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
  });

  const init: RequestInit = {
    method,
    headers: {
      origin,
      cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
      ...(body ? { "content-type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  };

  return new NextRequest(new URL(url, origin), init as any);
}

function createCustomerRequest(url: string, method = "GET"): NextRequest {
  const origin = "http://localhost:3000";
  const token = seal({
    id: "cust-123",
    name: "Customer User",
    email: "customer@gorkhakart.np",
    role: "customer",
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
  });

  return new NextRequest(new URL(url, origin), {
    method,
    headers: {
      origin,
      cookie: `${CUSTOMER_SESSION_COOKIE}=${token}`,
    },
  });
}

function createUnauthenticatedRequest(url: string, method = "GET"): NextRequest {
  const origin = "http://localhost:3000";
  return new NextRequest(new URL(url, origin), { method });
}

describe("Admin Analytics & Orders Fulfilment API Suite", () => {
  let backupOrdersContent: string | null = null;

  beforeEach(() => {
    if (fs.existsSync(ORDERS_FILE)) {
      backupOrdersContent = fs.readFileSync(ORDERS_FILE, "utf-8");
    } else {
      backupOrdersContent = null;
    }
  });

  afterEach(() => {
    if (backupOrdersContent !== null) {
      fs.writeFileSync(ORDERS_FILE, backupOrdersContent, "utf-8");
    } else if (fs.existsSync(ORDERS_FILE)) {
      fs.unlinkSync(ORDERS_FILE);
    }
  });

  describe("Security & Access Control", () => {
    it("rejects unauthenticated requests to /api/admin/analytics with 403", async () => {
      const req = createUnauthenticatedRequest("/api/admin/analytics");
      const res = await analyticsGet(req);
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.success).toBe(false);
    });

    it("rejects non-admin customer sessions to /api/admin/analytics with 403", async () => {
      const req = createCustomerRequest("/api/admin/analytics");
      const res = await analyticsGet(req);
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.success).toBe(false);
    });

    it("rejects unauthenticated requests to PATCH /api/admin/orders with 403", async () => {
      const req = createUnauthenticatedRequest("/api/admin/orders", "PATCH");
      const res = await ordersPatch(req);
      expect(res.status).toBe(403);
    });
  });

  describe("Genuine Empty State Calculations", () => {
    it("returns zero metrics and honest empty states when no orders exist", async () => {
      fs.writeFileSync(ORDERS_FILE, JSON.stringify([]), "utf-8");

      const req = createAdminRequest("/api/admin/analytics?timeframe=30d");
      const res = await analyticsGet(req);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.success).toBe(true);

      const kpis = json.data.kpis;
      expect(kpis.gmvNpr).toBe(0);
      expect(kpis.netSalesNpr).toBe(0);
      expect(kpis.ordersCount).toBe(0);
      expect(kpis.avgOrderValueNpr).toBe(0);
      expect(kpis.itemsSoldCount).toBe(0);
      expect(kpis.cancellationRatePct).toBe("0.0");
      expect(kpis.totalTaxCollectedNpr).toBe(0);
      expect(kpis.vatCollectedNpr).toBe(0);

      // Distinguishes zero from missing data
      expect(kpis.comparison.hasComparison).toBe(false);
      expect(kpis.comparison.gmvChangePct).toBeNull();

      // Chart trend hasData must be false
      expect(json.data.chartTrends.hasData).toBe(false);
      expect(json.data.chartTrends.salesSeriesNpr.every((v: number) => v === 0)).toBe(true);

      // Payment channels must show 0 orders and 0 amount, not fake 58% or 26%
      const pm = json.data.paymentMethodShare;
      expect(pm.cod.totalOrders).toBe(0);
      expect(pm.cod.verifiedPaidAmountNpr).toBe(0);
      expect(pm.esewa.totalOrders).toBe(0);
      expect(pm.esewa.verifiedPaidAmountNpr).toBe(0);
      expect(pm.khalti.totalOrders).toBe(0);

      // All 7 provinces returned with 0 orders and 0 revenue
      expect(json.data.geographicDistribution.provinces).toHaveLength(7);
      for (const prov of json.data.geographicDistribution.provinces) {
        expect(prov.orders).toBe(0);
        expect(prov.revenueNpr).toBe(0);
      }

      // Top products list is empty
      expect(json.data.topProducts).toEqual([]);
    });
  });

  describe("Real Multi-Province Orders Aggregation", () => {
    it("calculates accurate GMV, VAT, payment methods, and provinces from test orders", async () => {
      const testOrders = [
        {
          id: "ord-test-01",
          orderNumber: "GK-TEST-001",
          createdAt: new Date().toISOString(),
          status: "delivered",
          totalNpr: 5000,
          totalCents: 500000,
          taxNpr: 650,
          taxCents: 65000,
          vatNpr: 650,
          exciseNpr: 0,
          paymentMethod: "esewa",
          paymentStatus: "PAID",
          province: "Bagmati Province",
          city: "Kathmandu",
          customerName: "Aarav Sharma",
          items: [
            {
              id: "item-01",
              sku: "GK-HAN-001",
              name: "Authentic Khukuri",
              category: "Handicrafts & Art",
              quantity: 1,
              unitPriceNpr: 5000,
              lineTotalNpr: 5000,
            },
          ],
        },
        {
          id: "ord-test-02",
          orderNumber: "GK-TEST-002",
          createdAt: new Date().toISOString(),
          status: "confirmed",
          totalNpr: 2000,
          totalCents: 200000,
          taxNpr: 260,
          taxCents: 26000,
          vatNpr: 260,
          exciseNpr: 0,
          paymentMethod: "cod",
          paymentStatus: "PENDING",
          province: "Gandaki Province",
          city: "Pokhara",
          customerName: "Bikash Gurung",
          items: [
            {
              id: "item-02",
              sku: "GK-TEA-001",
              name: "Ilam Orthodox Tea",
              category: "Beverages",
              quantity: 2,
              unitPriceNpr: 1000,
              lineTotalNpr: 2000,
            },
          ],
        },
        {
          id: "ord-test-03",
          orderNumber: "GK-TEST-003",
          createdAt: new Date().toISOString(),
          status: "cancelled",
          totalNpr: 1500,
          totalCents: 150000,
          taxNpr: 195,
          taxCents: 19500,
          paymentMethod: "khalti",
          paymentStatus: "CANCELLED",
          province: "Koshi Province",
          city: "Biratnagar",
          items: [],
        },
      ];

      fs.writeFileSync(ORDERS_FILE, JSON.stringify(testOrders), "utf-8");

      const req = createAdminRequest("/api/admin/analytics?timeframe=30d");
      const res = await analyticsGet(req);
      expect(res.status).toBe(200);

      const json = await res.json();
      const kpis = json.data.kpis;

      // GMV excludes cancelled orders: 5000 + 2000 = 7000
      expect(kpis.gmvNpr).toBe(7000);
      expect(kpis.ordersCount).toBe(3);
      expect(kpis.completedOrdersCount).toBe(1);
      expect(kpis.confirmedOrdersCount).toBe(1);
      expect(kpis.cancelledOrdersCount).toBe(1);
      expect(kpis.itemsSoldCount).toBe(3); // 1 Khukuri + 2 Teas
      expect(kpis.vatCollectedNpr).toBe(910); // 650 + 260

      // Verified vs Pending payments
      const pm = json.data.paymentMethodShare;
      expect(pm.esewa.verifiedPaidCount).toBe(1);
      expect(pm.esewa.verifiedPaidAmountNpr).toBe(5000);
      expect(pm.cod.pendingCount).toBe(1);
      expect(pm.cod.pendingAmountNpr).toBe(2000);

      // Top products verification
      expect(json.data.topProducts).toHaveLength(2);
      expect(json.data.topProducts[0].sku).toBe("GK-TEA-001"); // 2 units
      expect(json.data.topProducts[1].sku).toBe("GK-HAN-001"); // 1 unit

      // Geographic distribution
      const bagmati = json.data.geographicDistribution.provinces.find((p: any) => p.code === "BAGMATI");
      expect(bagmati.orders).toBe(1);
      expect(bagmati.revenueNpr).toBe(5000);
      expect(bagmati.topCities).toContain("Kathmandu");

      const gandaki = json.data.geographicDistribution.provinces.find((p: any) => p.code === "GANDAKI");
      expect(gandaki.orders).toBe(1);
      expect(gandaki.revenueNpr).toBe(2000);
      expect(gandaki.topCities).toContain("Pokhara");

      const karnali = json.data.geographicDistribution.provinces.find((p: any) => p.code === "KARNALI");
      expect(karnali.orders).toBe(0);
      expect(karnali.revenueNpr).toBe(0);
    });
  });

  describe("Orders Fulfilment Status Transitions", () => {
    it("returns 404 when updating non-existent order", async () => {
      fs.writeFileSync(ORDERS_FILE, JSON.stringify([]), "utf-8");

      const req = createAdminRequest("/api/admin/orders", "PATCH", {
        orderId: "non-existent-order-id",
        status: "shipped",
      });
      const res = await ordersPatch(req);
      expect(res.status).toBe(404);
      const json = await res.json();
      expect(json.error).toBe("Order not found.");
    });

    it("returns 400 with descriptive error when status transition is invalid", async () => {
      const testOrder = {
        id: "ord-test-cancelled",
        orderNumber: "GK-CANCELLED-001",
        createdAt: new Date().toISOString(),
        status: "cancelled",
        totalNpr: 1000,
        totalCents: 100000,
        items: [],
      };
      fs.writeFileSync(ORDERS_FILE, JSON.stringify([testOrder]), "utf-8");

      // Cannot transition from cancelled to shipped
      const req = createAdminRequest("/api/admin/orders", "PATCH", {
        orderId: "ord-test-cancelled",
        status: "shipped",
      });
      const res = await ordersPatch(req);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toContain("Invalid status transition: cannot change order status from 'cancelled' to 'shipped'");
    });

    it("successfully transitions confirmed order to shipped with tracking number", async () => {
      const testOrder = {
        id: "ord-test-confirmed",
        orderNumber: "GK-CONFIRMED-001",
        createdAt: new Date().toISOString(),
        status: "confirmed",
        totalNpr: 2500,
        totalCents: 250000,
        items: [],
      };
      fs.writeFileSync(ORDERS_FILE, JSON.stringify([testOrder]), "utf-8");

      const req = createAdminRequest("/api/admin/orders", "PATCH", {
        orderId: "ord-test-confirmed",
        status: "shipped",
        trackingNumber: "GK-EXP-9999",
      });
      const res = await ordersPatch(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.status).toBe("shipped");
      expect(json.data.trackingNumber).toBe("GK-EXP-9999");
    });
  });
});
