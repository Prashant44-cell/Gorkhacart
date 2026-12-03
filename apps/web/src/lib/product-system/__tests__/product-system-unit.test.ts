import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { resolveDataDir } from "@/lib/data-dir";
import { webCatalogStore, CatalogValidationError } from "@/lib/catalog-store";
import {
  generateProductSlug,
  normalizeAndValidateImages,
  normalizeSku,
  serializeJsonLdSafe,
  validateOfferPayload,
  validateSafeMediaUrl,
  validateVariantInput,
} from "../validation";
import {
  createAdminOffer,
  evaluateLineOffer,
} from "../offers";
import { computeRatingSummary } from "../reviews";
import { getRelatedProductsDeterministic } from "../related";
import { PersistenceError, assertLocalFallbackAllowed } from "../storage";

const DATA_DIR = resolveDataDir();
const FILES = ["products.json", "product_offers.json", "product_reviews.json", "product_events.json", "admin_audit_logs.json"];
const BACKUPS = new Map<string, string | null>();

function snapshotFiles() {
  for (const f of FILES) {
    const p = path.join(DATA_DIR, f);
    BACKUPS.set(f, fs.existsSync(p) ? fs.readFileSync(p, "utf-8") : null);
  }
}

function restoreFiles() {
  for (const [f, content] of BACKUPS.entries()) {
    const p = path.join(DATA_DIR, f);
    if (content === null) {
      if (fs.existsSync(p)) fs.unlinkSync(p);
    } else {
      fs.writeFileSync(p, content, "utf-8");
    }
  }
}

describe("Product System Unit Rules & Security Validators", () => {
  const origEnv = { ...process.env };
  snapshotFiles();

  beforeEach(() => {
    process.env = { ...origEnv };
    webCatalogStore.clearAllProducts();
    for (const f of ["product_offers.json", "product_reviews.json", "product_events.json"]) {
      const p = path.join(DATA_DIR, f);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
  });

  afterAll(() => {
    process.env = { ...origEnv };
    restoreFiles();
  });

  it("validates safe HTTPS media URLs and blocks javascript, data, SVG scripts, and oversized uploads", () => {
    expect(validateSafeMediaUrl("https://cdn.gorkhakart.com/p/bowl.webp").valid).toBe(true);
    expect(validateSafeMediaUrl("/product-placeholder.svg").valid).toBe(true);
    expect(validateSafeMediaUrl("javascript:alert(1)").valid).toBe(false);
    expect(validateSafeMediaUrl("data:text/html,<script>alert(1)</script>").valid).toBe(false);
    expect(validateSafeMediaUrl("http://insecure.example.com/a.jpg").valid).toBe(false);
    expect(validateSafeMediaUrl("https://evil.example.com/xss.svg").valid).toBe(false);
    expect(validateSafeMediaUrl("https://evil.example.com/payload.exe").valid).toBe(false);
    expect(
      validateSafeMediaUrl("https://cdn.gorkhakart.com/p/a.jpg", { sizeBytes: 12 * 1024 * 1024 }).valid
    ).toBe(false);

    const noAlt = normalizeAndValidateImages([{ url: "https://cdn.gorkhakart.com/a.jpg", altText: "" }]);
    expect(noAlt.valid).toBe(false);
  });

  it("escapes HTML-sensitive characters in JSON-LD serialization", () => {
    const serialized = serializeJsonLdSafe({ name: '</script><script>alert("xss")</script>&test' });
    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c/script\\u003e");
    expect(serialized).toContain("\\u0026");
  });

  it("enforces variant SKU uniqueness, attribute uniqueness, and compareAtPrice > selling price", () => {
    expect(normalizeSku("gk lap 16gb")).toBe("GK-LAP-16GB");
    expect(generateProductSlug("MacBook Air M3!", "GK-MBA-1")).toBe("macbook-air-m3-gk-mba-1");

    const v1 = validateVariantInput({
      name: "16GB / Silver",
      sku: "GK-LAP-16S",
      price: 150000,
      compareAtPrice: 165000,
      stock: 4,
      options: { RAM: "16GB", Color: "Silver" },
    });
    expect(v1.valid).toBe(true);

    // Compare-at <= price must fail
    const badCap = validateVariantInput({
      name: "Invalid",
      sku: "GK-BAD-1",
      price: 1500,
      compareAtPrice: 1500,
      stock: 2,
      options: { Size: "M" },
    });
    expect(badCap.valid).toBe(false);

    // Duplicate attributes must fail even in different key order
    const dupAttr = validateVariantInput(
      {
        name: "Silver / 16GB",
        sku: "GK-LAP-16S-2",
        price: 150000,
        stock: 3,
        options: { Color: "silver", RAM: "16gb" },
      },
      [v1.variant!]
    );
    expect(dupAttr.valid).toBe(false);

    expect(() =>
      webCatalogStore.addProduct({
        name: "Invalid Discount Product",
        basePrice: 2000,
        compareAtPrice: 1800,
      })
    ).toThrow(CatalogValidationError);
  });

  it("evaluates active offers vs expired offers and keeps post-payment cashback separate from payable discount", () => {
    const prod = webCatalogStore.addProduct({
      name: "Offer Test Headphones",
      basePrice: 10000,
      sku: "GK-OFFER-TEST",
      totalStock: 10,
    });

    const now = Date.now();
    // Instant 10% discount capped at 800 NPR for all methods
    const discOffer = createAdminOffer(
      {
        productId: prod.id,
        title: "Festive 10% Instant Off",
        paymentMethod: "all",
        offerType: "PERCENT_DISCOUNT",
        discountValue: 10,
        minimumOrderNpr: 5000,
        maximumDiscountNpr: 800,
        startsAt: new Date(now - 60_000).toISOString(),
        endsAt: new Date(now + 3600_000).toISOString(),
      },
      "admin-1"
    );
    expect(discOffer.success).toBe(true);

    const evalCod = evaluateLineOffer({
      productId: prod.id,
      lineSubtotalNpr: 10000,
      paymentMethod: "cod",
    });
    expect(evalCod.instantDiscountNpr).toBe(800);
    expect(evalCod.cashbackAmountNpr).toBe(0);
    expect(evalCod.cashbackStatus).toBe("NONE");

    // Below minimum order returns zero discount
    const evalLow = evaluateLineOffer({
      productId: prod.id,
      lineSubtotalNpr: 3000,
      paymentMethod: "cod",
    });
    expect(evalLow.instantDiscountNpr).toBe(0);

    // Cashback offer strictly for eSewa: sets PENDING cashback, zero instant reduction
    const cbOffer = createAdminOffer(
      {
        productId: prod.id,
        title: "eSewa 15% Cashback",
        paymentMethod: "esewa",
        offerType: "CASHBACK_PERCENT",
        cashbackValue: 15,
        minimumOrderNpr: 1000,
        startsAt: new Date(now - 60_000).toISOString(),
        endsAt: new Date(now + 3600_000).toISOString(),
      },
      "admin-1"
    );
    expect(cbOffer.success).toBe(true);

    const evalEsewa = evaluateLineOffer({
      productId: prod.id,
      lineSubtotalNpr: 10000,
      paymentMethod: "esewa",
      requestedOfferId: cbOffer.offer!.id,
    });
    expect(evalEsewa.instantDiscountNpr).toBe(0);
    expect(evalEsewa.cashbackAmountNpr).toBe(1500);
    expect(evalEsewa.cashbackStatus).toBe("PENDING");

    // Expired offer validation
    const expiredRes = validateOfferPayload({
      productId: prod.id,
      title: "Bad Dates",
      paymentMethod: "all",
      offerType: "FLAT_DISCOUNT",
      discountValue: 100,
      startsAt: new Date(now).toISOString(),
      endsAt: new Date(now - 1000).toISOString(),
    });
    expect(expiredRes.valid).toBe(false);
  });

  it("computes honest null/zero rating summary with no reviews and excludes hidden reviews", () => {
    expect(computeRatingSummary([])).toEqual({
      averageRating: null,
      reviewCount: 0,
      verifiedReviewCount: 0,
      breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    });

    const summary = computeRatingSummary([
      {
        id: "r1",
        authorName: "Sita",
        verifiedPurchase: true,
        rating: 5,
        comment: "Great",
        status: "APPROVED",
        createdAt: new Date().toISOString(),
      },
      {
        id: "r2",
        authorName: "Hari",
        verifiedPurchase: false,
        rating: 3,
        comment: "Okay",
        status: "APPROVED",
        createdAt: new Date().toISOString(),
      },
      {
        id: "r3",
        authorName: "Spam",
        verifiedPurchase: false,
        rating: 1,
        comment: "Hidden",
        status: "HIDDEN",
        createdAt: new Date().toISOString(),
      },
    ]);
    expect(summary.reviewCount).toBe(2);
    expect(summary.verifiedReviewCount).toBe(1);
    expect(summary.averageRating).toBe(4);
  });

  it("resolves deterministic related products excluding current, inactive, out-of-stock, and blocked products", () => {
    const main = webCatalogStore.addProduct({
      name: "Base Espresso Machine",
      category: "Appliances",
      brand: "Himalayan Roast",
      basePrice: 18000,
      totalStock: 10,
    });
    const relGood = webCatalogStore.addProduct({
      name: "Espresso Grinder",
      category: "Appliances",
      brand: "Himalayan Roast",
      basePrice: 6000,
      totalStock: 8,
    });
    const relBlocked = webCatalogStore.addProduct({
      name: "Blocked Kettle",
      category: "Appliances",
      brand: "Himalayan Roast",
      basePrice: 4000,
      totalStock: 10,
    });
    const relOutOfStock = webCatalogStore.addProduct({
      name: "Out of Stock Blender",
      category: "Appliances",
      basePrice: 5000,
      totalStock: 0,
    });
    const relDraft = webCatalogStore.addProduct({
      name: "Draft Toaster",
      category: "Appliances",
      basePrice: 3000,
      totalStock: 10,
      status: "DRAFT",
      isActive: false,
    });

    webCatalogStore.updateProduct(
      main.id,
      { blockedRelatedIds: [relBlocked.id] },
      "admin-1"
    );

    const related = getRelatedProductsDeterministic(main.id, 4);
    const ids = related.map((p) => p.id);
    expect(ids).toContain(relGood.id);
    expect(ids).not.toContain(main.id);
    expect(ids).not.toContain(relBlocked.id);
    expect(ids).not.toContain(relOutOfStock.id);
    expect(ids).not.toContain(relDraft.id);
  });

  it("fails closed in production when Postgres is required and DATABASE_URL is missing", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.REQUIRE_POSTGRES = "true";
    delete process.env.DATABASE_URL;

    expect(() => assertLocalFallbackAllowed()).toThrow(PersistenceError);
  });
});
