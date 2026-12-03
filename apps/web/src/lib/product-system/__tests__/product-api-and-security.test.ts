import fs from "node:fs";
import path from "node:path";
import { scryptSync } from "node:crypto";
import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { NextRequest } from "next/server";
import { resolveDataDir } from "@/lib/data-dir";
import { webCatalogStore } from "@/lib/catalog-store";
import { saveDeliverySettings } from "@/lib/delivery-rates";
import {
  ADMIN_SESSION_COOKIE,
  CUSTOMER_SESSION_COOKIE,
  getAdminPasswordFingerprint,
  seal,
} from "@/lib/session";
import {
  GET as catalogProductsGet,
  POST as catalogProductsPost,
} from "@/app/api/catalog/products/route";
import { GET as catalogDetailGet } from "@/app/api/catalog/products/[id]/route";
import { POST as createVariantPost } from "@/app/api/admin/catalog/products/[id]/variants/route";
import { PATCH as adminProductPatch } from "@/app/api/admin/catalog/products/[id]/route";
import { POST as adminOffersPost } from "@/app/api/admin/offers/route";
import { POST as adminWarehousesPost } from "@/app/api/admin/warehouses/route";
import { POST as deliveryQuotePost } from "@/app/api/checkout/delivery-quote/route";
import { POST as checkoutOrderPost } from "@/app/api/checkout/orders/route";
import { PATCH as adminOrdersPatch } from "@/app/api/admin/orders/route";
import {
  GET as reviewsGet,
  POST as reviewsPost,
} from "@/app/api/catalog/products/[id]/reviews/route";
import { POST as reportReviewPost } from "@/app/api/catalog/reviews/[reviewId]/report/route";
import { PATCH as adminModerateReviewPatch } from "@/app/api/admin/reviews/[reviewId]/route";

const DATA_DIR = resolveDataDir();
const FILES = [
  "products.json",
  "orders.json",
  "delivery_settings.json",
  "product_offers.json",
  "cashback_ledger.json",
  "product_reviews.json",
  "review_reports.json",
  "warehouses.json",
  "variant_inventory.json",
  "variant_inventory_movements.json",
  "product_events.json",
  "admin_audit_logs.json",
];
const BACKUPS = new Map<string, string | null>();

function snapshotAll() {
  for (const f of FILES) {
    const p = path.join(DATA_DIR, f);
    BACKUPS.set(f, fs.existsSync(p) ? fs.readFileSync(p, "utf-8") : null);
  }
}

function restoreAll() {
  for (const [f, raw] of BACKUPS.entries()) {
    const p = path.join(DATA_DIR, f);
    if (raw === null) {
      if (fs.existsSync(p)) fs.unlinkSync(p);
    } else {
      fs.writeFileSync(p, raw, "utf-8");
    }
  }
}

const TEST_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const TEST_ADMIN_EMAIL = "admin@gorkhakart.np";
const TEST_SALT = "4a1f8b2c9e3d5a7f1b2c3d4e5f6a7b8c";
const TEST_HASH = `${TEST_SALT}:${scryptSync("AdminSecret2026!", TEST_SALT, 64).toString("hex")}`;

function buildAdminRequest(url: string, method = "POST", body?: unknown, origin = "http://localhost:3000") {
  const token = seal({
    id: "admin-root",
    name: "GorkhaKart Admin",
    email: TEST_ADMIN_EMAIL,
    role: "admin",
    pwdHash: getAdminPasswordFingerprint(),
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
  });
  return new NextRequest(new URL(url, "http://localhost:3000"), {
    method,
    headers: {
      origin,
      "content-type": "application/json",
      cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

function buildCustomerRequest(
  url: string,
  method = "POST",
  body?: unknown,
  customerId = "cust-e2e-1",
  extraHeaders: Record<string, string> = {}
) {
  const token = seal({
    id: customerId,
    name: "Aarav Shrestha",
    email: `${customerId}@gorkhakart.np`,
    role: "customer",
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
  });
  return new NextRequest(new URL(url, "http://localhost:3000"), {
    method,
    headers: {
      origin: "http://localhost:3000",
      "content-type": "application/json",
      cookie: `${CUSTOMER_SESSION_COOKIE}=${token}`,
      ...extraHeaders,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("Product Details Full-Stack API, Security & E2E Flow", () => {
  const origEnv = { ...process.env };
  snapshotAll();

  beforeEach(() => {
    process.env = { ...origEnv };
    process.env.SESSION_SECRET = TEST_SECRET;
    process.env.ADMIN_EMAIL = TEST_ADMIN_EMAIL;
    process.env.ADMIN_PASSWORD_HASH = TEST_HASH;

    for (const f of FILES) {
      const p = path.join(DATA_DIR, f);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
    webCatalogStore.clearAllProducts();

    saveDeliverySettings(
      {
        dispatchLocation: {
          label: "Kathmandu Central Hub",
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
            name: "Kathmandu Valley Express",
            province: "Bagmati",
            districts: ["Kathmandu", "Lalitpur", "Bhaktapur"],
            deliveryFeeNpr: 60,
            estimatedDeliveryDays: "1-2 days",
            minOrderForFreeDelivery: 10000,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        auditLog: [],
        updatedAt: new Date().toISOString(),
      },
      "admin-root",
      "create_zone",
      "Seeded KTM express zone"
    );
  });

  afterAll(() => {
    process.env = { ...origEnv };
    restoreAll();
  });

  it("enforces role isolation and CSRF origin validation across catalog/admin endpoints", async () => {
    // Customer blocked from creating product (403)
    const custCreateRes = await catalogProductsPost(
      buildCustomerRequest("/api/catalog/products", "POST", {
        name: "Unauthorized Item",
        basePrice: 500,
        totalStock: 5,
      })
    );
    expect(custCreateRes.status).toBe(403);

    // Cross-origin blocked (403)
    const csrfRes = await catalogProductsPost(
      buildAdminRequest(
        "/api/catalog/products",
        "POST",
        { name: "Blocked Origin", basePrice: 500, totalStock: 5 },
        "https://evil.attacker.example"
      )
    );
    expect(csrfRes.status).toBe(403);

    // Public list omits draft/inactive unless admin requests includeInactive=true
    const draftRes = await catalogProductsPost(
      buildAdminRequest("/api/catalog/products", "POST", {
        name: "Hidden Draft Bowl",
        basePrice: 1200,
        totalStock: 5,
        status: "DRAFT",
      })
    );
    expect(draftRes.status).toBe(201);
    const draftJson = await draftRes.json();

    const publicDetail = await catalogDetailGet(
      new NextRequest(`http://localhost:3000/api/catalog/products/${draftJson.data.id}`),
      { params: Promise.resolve({ id: draftJson.data.id }) }
    );
    expect(publicDetail.status).toBe(404);

    const custInactiveQuery = await catalogProductsGet(
      buildCustomerRequest("/api/catalog/products?includeInactive=true", "GET")
    );
    expect(custInactiveQuery.status).toBe(403);
  });

  it("executes full E2E lifecycle: Admin create -> variant/warehouse/offer -> quote -> idempotent checkout -> deliver -> review & report moderation", async () => {
    // 1. Admin creates rich product with XSS attempt sanitized + real specs/box/warranty
    const createRes = await catalogProductsPost(
      buildAdminRequest("/api/catalog/products", "POST", {
        name: "<b>Himalayan Mechanical Keyboard</b>",
        shortDescription: "Hot-swappable Nepali edition keyboard",
        description: "Built for endurance<script>alert(1)</script> in Kathmandu.",
        category: "Electronics",
        brand: "GorkhaTech",
        sku: "GK-MECH-KB",
        basePrice: 4500,
        compareAtPrice: 5500,
        totalStock: 0,
        productImages: [
          { url: "https://cdn.gorkhakart.com/kb-main.webp", altText: "Mechanical Keyboard Front" },
        ],
        specifications: [
          { specificationGroup: "Build", specificationKey: "Switches", specificationValue: "Tactile Brown" },
        ],
        boxContents: [{ itemName: "Keyboard Unit", quantity: 1 }, { itemName: "Braided USB-C Cable", quantity: 1 }],
        warrantyDetails: {
          durationMonths: 12,
          provider: "GorkhaTech Nepal Service Center",
          coverage: "1-year switch and PCB warranty",
        },
        usageInstructions: "Connect via braided USB-C cable.",
        careInstructions: "Keep dry and dust-free.",
        fragile: true,
      })
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()).data;
    expect(created.name).not.toContain("<script>");
    expect(created.description).not.toContain("<script>");

    // 2. Admin adds SKU variant & allocates warehouse inventory
    const varRes = await createVariantPost(
      buildAdminRequest(`/api/admin/catalog/products/${created.id}/variants`, "POST", {
        name: "Black / Red Switch",
        sku: "GK-MECH-KB-BLK",
        price: 4800,
        compareAtPrice: 5800,
        stock: 6,
        options: { Color: "Black", Switch: "Red" },
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(varRes.status).toBe(201);
    const variant = (await varRes.json()).data;

    const whRes = await adminWarehousesPost(
      buildAdminRequest("/api/admin/warehouses", "POST", {
        action: "set_variant_stock",
        sku: variant.sku,
        variantId: variant.id,
        availableQuantity: 8,
        reason: "Initial Kathmandu warehouse receipt",
      })
    );
    expect(whRes.status).toBe(200);

    // 3. Admin attaches active instant discount + eSewa cashback offer
    const now = Date.now();
    const offerRes = await adminOffersPost(
      buildAdminRequest("/api/admin/offers", "POST", {
        productId: created.id,
        title: "COD Instant Rs. 300 Off",
        paymentMethod: "cod",
        offerType: "FLAT_DISCOUNT",
        discountValue: 300,
        minimumOrderNpr: 4000,
        startsAt: new Date(now - 60_000).toISOString(),
        endsAt: new Date(now + 86_400_000).toISOString(),
      })
    );
    expect(offerRes.status).toBe(201);

    // 4. Customer loads public product detail (no fake rating, real offer, updated stock = 8)
    const detailRes = await catalogDetailGet(
      new NextRequest(`http://localhost:3000/api/catalog/products/${created.slug}`),
      { params: Promise.resolve({ id: created.slug }) }
    );
    expect(detailRes.status).toBe(200);
    const detailJson = await detailRes.json();
    expect(detailJson.data.variants[0].stock).toBe(8);
    expect(detailJson.data.offers.length).toBe(1);
    expect(detailJson.data.ratingSummary.averageRating).toBeNull();
    expect(detailJson.data.ratingSummary.reviewCount).toBe(0);

    // 5. Customer requests delivery quote by variantId
    const quoteRes = await deliveryQuotePost(
      buildCustomerRequest("/api/checkout/delivery-quote", "POST", {
        items: [{ productId: created.id, variantId: variant.id, sku: variant.sku, quantity: 1 }],
        paymentMethod: "cod",
        shippingAddress: {
          province: "Bagmati",
          district: "Kathmandu",
          municipality: "Kathmandu Metro",
        },
      })
    );
    expect(quoteRes.status).toBe(200);
    const quoteData = (await quoteRes.json()).data;
    expect(quoteData.supported).toBe(true);
    expect(quoteData.zoneName).toBe("Kathmandu Valley Express");

    // 6. Checkout attempts with forged price -> server MUST ignore forged price (10 NPR) and charge 4800 - 300 = 4500!
    // Plus Idempotency-Key deduplicates repeat requests without deducting stock twice!
    const idempotencyKey = "idem-kb-order-1";
    const checkoutPayload = {
      items: [
        {
          productId: created.id,
          variantId: variant.id,
          sku: variant.sku,
          quantity: 2,
          price: 10, // tampered client price must be ignored
          product: { id: created.id, basePrice: 10 },
        },
      ],
      fullName: "Aarav Shrestha",
      phone: "9841234567",
      province: "Bagmati",
      district: "Kathmandu",
      municipality: "Kathmandu Metro",
      city: "Kathmandu",
      address: "Thamel Street 12",
      paymentMethod: "cod",
    };

    const orderRes1 = await checkoutOrderPost(
      buildCustomerRequest("/api/checkout/orders", "POST", checkoutPayload, "cust-e2e-1", {
        "Idempotency-Key": idempotencyKey,
      })
    );
    expect(orderRes1.status).toBe(201);
    const orderJson1 = await orderRes1.json();
    // 2 * 4800 = 9600 gross - 300 instant offer = 9300 subtotal!
    expect(orderJson1.data.subtotal).toBe(9300);
    expect(orderJson1.data.instantDiscount).toBe(300);

    // Duplicate retry with same Idempotency-Key returns same orderId and does not deduct twice
    const orderRes2 = await checkoutOrderPost(
      buildCustomerRequest("/api/checkout/orders", "POST", checkoutPayload, "cust-e2e-1", {
        "Idempotency-Key": idempotencyKey,
      })
    );
    expect(orderRes2.status).toBe(200);
    expect((await orderRes2.json()).data.orderId).toBe(orderJson1.data.orderId);

    // Verify warehouse/variant stock dropped 8 -> 6 (deducted once for qty=2)
    const afterOrderDetail = await (
      await catalogDetailGet(new NextRequest(`http://localhost:3000/api/catalog/products/${created.id}`), {
        params: Promise.resolve({ id: created.id }),
      })
    ).json();
    expect(afterOrderDetail.data.variants[0].stock).toBe(6);

    // 7. Customer who did NOT receive delivery yet cannot submit a review (403)
    const prematureRevRes = await reviewsPost(
      buildCustomerRequest(`/api/catalog/products/${created.id}/reviews`, "POST", {
        rating: 5,
        title: "Premature Review",
        body: "Should be blocked before delivery",
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(prematureRevRes.status).toBe(403);

    // 8. Admin ships & delivers order -> unlocks verified review submission
    const shipRes = await adminOrdersPatch(
      buildAdminRequest("/api/admin/orders", "PATCH", {
        orderId: orderJson1.data.orderId,
        status: "shipped",
      })
    );
    expect(shipRes.status).toBe(200);

    const deliverRes = await adminOrdersPatch(
      buildAdminRequest("/api/admin/orders", "PATCH", {
        orderId: orderJson1.data.orderId,
        status: "delivered",
      })
    );
    expect(deliverRes.status).toBe(200);

    // Delivered buyer submits review -> approved with Verified Purchase badge
    const reviewRes = await reviewsPost(
      buildCustomerRequest(`/api/catalog/products/${created.id}/reviews`, "POST", {
        rating: 5,
        title: "Solid tactile keyboard",
        body: "Arrived cleanly packed<script>alert(1)</script> in Kathmandu!",
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(reviewRes.status).toBe(201);
    const revJson = await reviewRes.json();
    expect(revJson.data.verifiedPurchase).toBe(true);
    expect(revJson.data.body).not.toContain("<script>");

    // Duplicate review for same delivered purchase rejected (409)
    const dupReviewRes = await reviewsPost(
      buildCustomerRequest(`/api/catalog/products/${created.id}/reviews`, "POST", {
        rating: 4,
        title: "Second review",
        body: "Should fail because single delivered item already reviewed",
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(dupReviewRes.status).toBe(409);

    // 9. Reporting abuse 3 times escalates review to PENDING & hides from public; Admin can respond & re-approve
    for (const reporterId of ["cust-rep-1", "cust-rep-2", "cust-rep-3"]) {
      const repRes = await reportReviewPost(
        buildCustomerRequest(
          `/api/catalog/reviews/${revJson.data.id}/report`,
          "POST",
          { reason: "Suspicious review content flag test" },
          reporterId
        ),
        { params: Promise.resolve({ reviewId: revJson.data.id }) }
      );
      expect(repRes.status).toBe(201);
    }

    const moderatedList = await (
      await reviewsGet(new NextRequest(`http://localhost:3000/api/catalog/products/${created.id}/reviews`), {
        params: Promise.resolve({ id: created.id }),
      })
    ).json();
    expect(moderatedList.data.items.length).toBe(0);

    const modRes = await adminModerateReviewPatch(
      buildAdminRequest(`/api/admin/reviews/${revJson.data.id}`, "PATCH", {
        status: "APPROVED",
        adminResponse: "Verified buyer confirmed by GorkhaKart QA.",
      }),
      { params: Promise.resolve({ reviewId: revJson.data.id }) }
    );
    expect(modRes.status).toBe(200);

    // 10. Delivery-disabled product rejected by delivery quote endpoint
    await adminProductPatch(
      buildAdminRequest(`/api/admin/catalog/products/${created.id}`, "PATCH", {
        deliveryEligible: false,
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    const blockedQuoteRes = await deliveryQuotePost(
      buildCustomerRequest("/api/checkout/delivery-quote", "POST", {
        items: [{ productId: created.id, variantId: variant.id, quantity: 1 }],
        paymentMethod: "cod",
        shippingAddress: { province: "Bagmati", district: "Kathmandu" },
      })
    );
    expect(blockedQuoteRes.status).toBe(422);
  });
});
