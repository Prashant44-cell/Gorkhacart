import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { scryptSync } from "node:crypto";
import { DELETE as productsDelete, GET as productsGet } from "@/app/api/catalog/products/route";
import { GET as productDetailGet } from "@/app/api/catalog/products/[id]/route";
import { webCatalogStore } from "@/lib/catalog-store";
import { resolveDataDir } from "@/lib/data-dir";
import { seal, ADMIN_SESSION_COOKIE, CUSTOMER_SESSION_COOKIE, getAdminPasswordFingerprint } from "@/lib/session";
import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";

const DATA_DIR = resolveDataDir();
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

const TEST_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const TEST_ADMIN_EMAIL = "admin@gorkhakart.np";
const TEST_SALT = "4a1f8b2c9e3d5a7f1b2c3d4e5f6a7b8c";
const TEST_HASH = `${TEST_SALT}:${scryptSync("AdminSecret2026!", TEST_SALT, 64).toString("hex")}`;

function createAdminRequest(url: string, method = "DELETE"): NextRequest {
  const origin = "http://localhost:3000";
  const token = seal({
    id: "admin-root",
    name: "Gorkhacart Admin",
    email: TEST_ADMIN_EMAIL,
    role: "admin",
    pwdHash: getAdminPasswordFingerprint(),
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
  });

  return new NextRequest(new URL(url, origin), {
    method,
    headers: {
      origin,
      cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
    },
  });
}

function createCustomerRequest(url: string, method = "DELETE"): NextRequest {
  const origin = "http://localhost:3000";
  const token = seal({
    id: "cust-123",
    name: "Customer User",
    email: "cust@gorkhakart.np",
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

function createUnauthenticatedRequest(url: string, method = "DELETE"): NextRequest {
  const origin = "http://localhost:3000";
  return new NextRequest(new URL(url, origin), {
    method,
    headers: {
      origin,
    },
  });
}

describe("Admin Product Deletion & Archival Suite", () => {
  const originalEnv = { ...process.env };
  let savedProductsRaw: string | null = null;
  let savedOrdersRaw: string | null = null;

  beforeEach(() => {
    process.env.SESSION_SECRET = TEST_SECRET;
    process.env.ADMIN_EMAIL = TEST_ADMIN_EMAIL;
    process.env.ADMIN_PASSWORD_HASH = TEST_HASH;

    // Backup existing files if present
    if (fs.existsSync(PRODUCTS_FILE)) {
      savedProductsRaw = fs.readFileSync(PRODUCTS_FILE, "utf-8");
    } else {
      savedProductsRaw = null;
    }
    if (fs.existsSync(ORDERS_FILE)) {
      savedOrdersRaw = fs.readFileSync(ORDERS_FILE, "utf-8");
    } else {
      savedOrdersRaw = null;
    }

    webCatalogStore.clearAllProducts();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    // Restore original files
    if (savedProductsRaw !== null) {
      fs.writeFileSync(PRODUCTS_FILE, savedProductsRaw, "utf-8");
    }
    if (savedOrdersRaw !== null) {
      fs.writeFileSync(ORDERS_FILE, savedOrdersRaw, "utf-8");
    }
  });

  it("1. Successfully deletes an unreferenced product from catalog and disk", async () => {
    const item = webCatalogStore.addProduct({
      name: "Handmade Bamboo Basket",
      category: "Handicrafts & Art",
      basePrice: 1200,
      totalStock: 5,
    });

    expect(webCatalogStore.getProductByIdOrSku(item.id)).toBeDefined();
    expect(webCatalogStore.getProducts().some((p) => p.id === item.id)).toBe(true);

    const req = createAdminRequest(`/api/catalog/products?id=${encodeURIComponent(item.id)}`);
    const res = await productsDelete(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.message).toContain("Handmade Bamboo Basket");

    // Verify product is gone from public queries
    expect(webCatalogStore.getProductByIdOrSku(item.id)).toBeUndefined();
    expect(webCatalogStore.getProducts().some((p) => p.id === item.id)).toBe(false);

    // Verify persistence on disk
    const onDisk = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf-8"));
    expect(onDisk.some((p: any) => p.id === item.id)).toBe(false);
  });

  it("2. Safely archives (isActive: false) a product referenced by an existing order", async () => {
    const item = webCatalogStore.addProduct({
      name: "Historical Brass Kalash",
      category: "Handicrafts & Art",
      basePrice: 3500,
      totalStock: 2,
    });

    // Write a mock historical order referencing this item
    const mockOrder = [
      {
        id: "order-hist-001",
        orderNumber: "GK-HIST-001",
        items: [
          {
            id: item.id,
            sku: item.sku,
            name: item.name,
            price: item.basePrice,
            quantity: 1,
          },
        ],
      },
    ];
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(mockOrder, null, 2), "utf-8");

    const req = createAdminRequest(`/api/catalog/products?id=${encodeURIComponent(item.id)}`);
    const res = await productsDelete(req);
    expect(res.status).toBe(200);

    // Product must be excluded from public storefront and search
    expect(webCatalogStore.getProducts().some((p) => p.id === item.id)).toBe(false);
    expect(webCatalogStore.getProductByIdOrSku(item.id)).toBeUndefined();

    // Store detail route must return 404 for public shoppers
    const detailReq = new NextRequest(new URL(`/api/catalog/products/${item.id}`, "http://localhost:3000"));
    const detailRes = await productDetailGet(detailReq, { params: Promise.resolve({ id: item.id }) });
    expect(detailRes.status).toBe(404);

    // Order record must remain untouched
    const currentOrders = JSON.parse(fs.readFileSync(ORDERS_FILE, "utf-8"));
    expect(currentOrders[0].items[0].id).toBe(item.id);

    // On disk, the product record is preserved with isActive: false
    const onDisk = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf-8"));
    const archivedItem = onDisk.find((p: any) => p.id === item.id);
    expect(archivedItem).toBeDefined();
    expect(archivedItem.isActive).toBe(false);

    // Stock deduction on archived item must be rejected
    expect(webCatalogStore.deductStock(item.id, 1)).toBe(false);
  });

  it("3. Returns 404 when attempting to delete a nonexistent or already removed product", async () => {
    const req = createAdminRequest("/api/catalog/products?id=nonexistent-id-9999");
    const res = await productsDelete(req);
    expect(res.status).toBe(404);

    const data = await res.json();
    expect(data.success).toBe(false);
    expect(data.error).toContain("was not found");
  });

  it("4. Returns 400 when product ID is missing or malformed", async () => {
    const reqMissing = createAdminRequest("/api/catalog/products");
    const resMissing = await productsDelete(reqMissing);
    expect(resMissing.status).toBe(400);

    const reqEmpty = createAdminRequest("/api/catalog/products?id=%20%20");
    const resEmpty = await productsDelete(reqEmpty);
    expect(resEmpty.status).toBe(400);
  });

  it("5. Rejects unauthenticated and customer deletion attempts with 403 Forbidden", async () => {
    const item = webCatalogStore.addProduct({
      name: "Security Test Dhaka Cap",
      category: "Fashion",
      basePrice: 500,
    });

    // Unauthenticated attempt
    const unauthReq = createUnauthenticatedRequest(`/api/catalog/products?id=${item.id}`);
    const unauthRes = await productsDelete(unauthReq);
    expect(unauthRes.status).toBe(403);

    // Customer attempt
    const custReq = createCustomerRequest(`/api/catalog/products?id=${item.id}`);
    const custRes = await productsDelete(custReq);
    expect(custRes.status).toBe(403);

    // Product remains intact
    expect(webCatalogStore.getProductByIdOrSku(item.id)).toBeDefined();
  });

  it("6. Updates categories dynamically when products are deleted", async () => {
    const item = webCatalogStore.addProduct({
      name: "Single Category Item",
      category: "Rare Pottery",
      basePrice: 900,
    });

    const catsBefore = webCatalogStore.getActiveCategories();
    expect(catsBefore.some((c) => c.name === "Rare Pottery")).toBe(true);

    const req = createAdminRequest(`/api/catalog/products?id=${encodeURIComponent(item.id)}`);
    await productsDelete(req);

    const catsAfter = webCatalogStore.getActiveCategories();
    expect(catsAfter.some((c) => c.name === "Rare Pottery")).toBe(false);
  });

  it("7. Handles concurrent deletion requests gracefully and idempotently", async () => {
    const item = webCatalogStore.addProduct({
      name: "Concurrent Delete Item",
      category: "Handicrafts & Art",
      basePrice: 1500,
    });

    const req1 = createAdminRequest(`/api/catalog/products?id=${encodeURIComponent(item.id)}`);
    const req2 = createAdminRequest(`/api/catalog/products?id=${encodeURIComponent(item.id)}`);

    // Fire both requests simultaneously
    const [res1, res2] = await Promise.all([productsDelete(req1), productsDelete(req2)]);

    const statuses = [res1.status, res2.status].sort();
    // One must succeed (200), and the other must return 404 (already deleted)
    expect(statuses).toEqual([200, 404]);

    expect(webCatalogStore.getProductByIdOrSku(item.id)).toBeUndefined();
  });

  it("8. Persists deletion across store reload / server restart", async () => {
    const item = webCatalogStore.addProduct({
      name: "Restart Resilience Test",
      category: "Electronics",
      basePrice: 8000,
    });

    const req = createAdminRequest(`/api/catalog/products?id=${encodeURIComponent(item.id)}`);
    const res = await productsDelete(req);
    expect(res.status).toBe(200);

    // Simulate server restart by re-reading directly from file
    const fileContent = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf-8"));
    expect(fileContent.some((p: any) => p.id === item.id)).toBe(false);

    // Re-query public API route
    const getReq = new NextRequest(new URL("/api/catalog/products", "http://localhost:3000"));
    const getRes = await productsGet(getReq);
    const getData = await getRes.json();
    expect(getData.data.items.some((p: any) => p.id === item.id)).toBe(false);
  });

  it("9. Includes Cache-Control: no-store on products GET and DELETE to prevent stale UI caching", async () => {
    const getReq = new NextRequest(new URL("/api/catalog/products", "http://localhost:3000"));
    const getRes = await productsGet(getReq);
    expect(getRes.headers.get("Cache-Control")).toContain("no-store");

    const item = webCatalogStore.addProduct({
      name: "Cache Header Item",
      category: "Handicrafts & Art",
      basePrice: 500,
    });

    const delReq = createAdminRequest(`/api/catalog/products?id=${encodeURIComponent(item.id)}`);
    const delRes = await productsDelete(delReq);
    expect(delRes.headers.get("Cache-Control")).toContain("no-store");
  });

  it("10. Deletes product when Origin header is omitted by browser but same-origin referer or sec-fetch-site is present", async () => {
    const item = webCatalogStore.addProduct({
      name: "Browser Fetch Delete Item",
      category: "Handicrafts & Art",
      basePrice: 1600,
    });

    const token = seal({
      id: "admin-root",
      name: "Gorkhacart Admin",
      email: TEST_ADMIN_EMAIL,
      role: "admin",
      pwdHash: getAdminPasswordFingerprint(),
      expiresAt: Math.floor(Date.now() / 1000) + 3600,
    });

    // Browser same-origin DELETE without an explicit Origin header
    const req = new NextRequest(new URL(`/api/catalog/products?id=${encodeURIComponent(item.id)}`, "http://localhost:3000"), {
      method: "DELETE",
      headers: {
        host: "localhost:3000",
        referer: "http://localhost:3000/admin/products",
        "sec-fetch-site": "same-origin",
        cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
      },
    });

    const res = await productsDelete(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.success).toBe(true);
    expect(webCatalogStore.getProductByIdOrSku(item.id)).toBeUndefined();
  });

  it("11. Deletes product when id is passed in JSON request body", async () => {
    const item = webCatalogStore.addProduct({
      name: "JSON Body Delete Item",
      category: "Handicrafts & Art",
      basePrice: 2200,
    });

    const token = seal({
      id: "admin-root",
      name: "Gorkhacart Admin",
      email: TEST_ADMIN_EMAIL,
      role: "admin",
      pwdHash: getAdminPasswordFingerprint(),
      expiresAt: Math.floor(Date.now() / 1000) + 3600,
    });

    const req = new NextRequest(new URL("/api/catalog/products", "http://localhost:3000"), {
      method: "DELETE",
      headers: {
        origin: "http://localhost:3000",
        "content-type": "application/json",
        cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
      },
      body: JSON.stringify({ id: item.id }),
    });

    const res = await productsDelete(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.success).toBe(true);
    expect(webCatalogStore.getProductByIdOrSku(item.id)).toBeUndefined();
  });

  it("12. Blocks cross-origin deletion attempt from malicious origin with HTTP 403", async () => {
    const item = webCatalogStore.addProduct({
      name: "CSRF Protected Item",
      category: "Handicrafts & Art",
      basePrice: 9900,
    });

    const token = seal({
      id: "admin-root",
      name: "Gorkhacart Admin",
      email: TEST_ADMIN_EMAIL,
      role: "admin",
      pwdHash: getAdminPasswordFingerprint(),
      expiresAt: Math.floor(Date.now() / 1000) + 3600,
    });

    const maliciousReq = new NextRequest(new URL(`/api/catalog/products?id=${encodeURIComponent(item.id)}`, "http://localhost:3000"), {
      method: "DELETE",
      headers: {
        origin: "https://malicious-attacker.com",
        cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
      },
    });

    const res = await productsDelete(maliciousReq);
    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.error).toContain("Administrator authorization is required");
    // Verify item remains undeleted
    expect(webCatalogStore.getProductByIdOrSku(item.id)).toBeDefined();
  });
});
