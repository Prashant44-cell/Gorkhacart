import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";
import fs from "node:fs";
import path from "node:path";
import {
  createSession,
  CUSTOMER_SESSION_COOKIE,
  ADMIN_SESSION_COOKIE,
} from "@/lib/session";
import { resolveDataDir } from "@/lib/data-dir";
import { GET as profileGet, PUT as profilePut } from "@/app/api/user/profile/route";
import {
  GET as addressesGet,
  POST as addressesPost,
  PUT as addressesPut,
  DELETE as addressesDelete,
} from "@/app/api/user/addresses/route";
import { GET as myOrdersGet } from "@/app/api/orders/my-orders/route";
import { GET as returnsGet, POST as returnsPost } from "@/app/api/orders/returns/route";
import {
  GET as wishlistGet,
  POST as wishlistPost,
  DELETE as wishlistDelete,
} from "@/app/api/user/wishlist/route";
import {
  getCustomerProfile,
  updateCustomerProfile,
  getCustomerAddresses,
  createCustomerAddress,
  updateCustomerAddress,
  deleteCustomerAddress,
  eraseCustomerPersonalData,
} from "@/lib/customer-store";
import { useCartStore, getCartStorageKey } from "@/store/cart-store";
import { webCatalogStore } from "@/lib/catalog-store";

describe("Gorkhacart Customer Profile, Address & Data Sovereignty Suite", () => {
  const originalEnv = { ...process.env };
  const DATA_DIR = resolveDataDir();
  const PROFILES_FILE = path.join(DATA_DIR, "customer_profiles.json");
  const ADDRESSES_FILE = path.join(DATA_DIR, "customer_addresses.json");
  const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
  const RETURNS_FILE = path.join(DATA_DIR, "customer_returns.json");
  const WISHLISTS_FILE = path.join(DATA_DIR, "customer_wishlists.json");

  // Backup existing data files
  const backups: Record<string, string | null> = {};

  const customerA = {
    id: "cust-nepal-001",
    name: "Sita Sharma",
    email: "sita@customer.gorkhakart.np",
    role: "customer" as const,
  };

  const customerB = {
    id: "cust-nepal-002",
    name: "Ramesh Thapa",
    email: "ramesh@customer.gorkhakart.np",
    role: "customer" as const,
  };

  const adminUser = {
    id: "admin-owner-001",
    name: "Store Owner",
    email: "admin@gorkhakart.np",
    role: "admin" as const,
  };

  let tokenA: string;
  let tokenB: string;
  let tokenAdmin: string;

  beforeEach(() => {
    process.env.SESSION_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    // Backup files
    for (const f of [PROFILES_FILE, ADDRESSES_FILE, ORDERS_FILE, RETURNS_FILE, WISHLISTS_FILE]) {
      backups[f] = fs.existsSync(f) ? fs.readFileSync(f, "utf-8") : null;
    }

    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    // Initialize fresh mock data
    fs.writeFileSync(PROFILES_FILE, JSON.stringify([], null, 2), "utf-8");
    fs.writeFileSync(ADDRESSES_FILE, JSON.stringify([], null, 2), "utf-8");
    fs.writeFileSync(ORDERS_FILE, JSON.stringify([], null, 2), "utf-8");
    fs.writeFileSync(RETURNS_FILE, JSON.stringify([], null, 2), "utf-8");
    fs.writeFileSync(WISHLISTS_FILE, JSON.stringify([], null, 2), "utf-8");

    // Generate tokens
    tokenA = createSession(customerA).token;
    tokenB = createSession(customerB).token;
    tokenAdmin = createSession(adminUser).token;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    // Restore backups
    for (const [f, content] of Object.entries(backups)) {
      if (content !== null) {
        fs.writeFileSync(f, content, "utf-8");
      } else if (fs.existsSync(f)) {
        try {
          fs.unlinkSync(f);
        } catch {}
      }
    }
    vi.restoreAllMocks();
  });

  function createReq(
    url: string,
    options: {
      method?: string;
      token?: string;
      roleCookie?: "customer" | "admin";
      body?: any;
    } = {}
  ): NextRequest {
    const origin = "http://localhost:3000";
    const method = options.method || (options.body ? "POST" : "GET");
    const headers = new Headers();
    headers.set("origin", origin);
    if (options.body) headers.set("content-type", "application/json");

    if (options.token) {
      const cookieName =
        options.roleCookie === "admin" ? ADMIN_SESSION_COOKIE : CUSTOMER_SESSION_COOKIE;
      headers.set("cookie", `${cookieName}=${options.token}`);
    }

    return new NextRequest(new URL(url, origin), {
      method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  }

  // =========================================================================
  // 1. Customer Profile & Strict Field Allowlist
  // =========================================================================
  describe("Customer Profile Isolation & Strict Field Allowlist", () => {
    it("rejects unauthenticated profile access with 401", async () => {
      const req = createReq("/api/user/profile");
      const res = await profileGet(req);
      expect(res.status).toBe(401);
    });

    it("rejects admin session from accessing customer profile (customer-only boundary)", async () => {
      const req = createReq("/api/user/profile", {
        token: tokenAdmin,
        roleCookie: "admin",
      });
      const res = await profileGet(req);
      expect(res.status).toBe(401);
    });

    it("allows Customer A to view and update their profile", async () => {
      // 1. Get profile (initializes default)
      const getReq = createReq("/api/user/profile", { token: tokenA });
      const getRes = await profileGet(getReq);
      expect(getRes.status).toBe(200);
      const getData = await getRes.json();
      expect(getData.success).toBe(true);
      expect(getData.profile.customerId).toBe(customerA.id);
      expect(getData.profile.email).toBe(customerA.email);

      // 2. Update profile with valid Nepal details
      const putReq = createReq("/api/user/profile", {
        method: "PUT",
        token: tokenA,
        body: {
          fullName: "Sita Sharma Adhikari",
          phone: "+977 9841234567",
          preferredLanguage: "ne",
        },
      });
      const putRes = await profilePut(putReq);
      expect(putRes.status).toBe(200);
      const putData = await putRes.json();
      expect(putData.success).toBe(true);
      expect(putData.profile.fullName).toBe("Sita Sharma Adhikari");
      expect(putData.profile.phone).toBe("+9779841234567");
      expect(putData.profile.preferredLanguage).toBe("ne");
    });

    it("strips malicious role/permission elevation attempts (Strict Field Allowlist)", async () => {
      const maliciousBody = {
        fullName: "Sita Hacked",
        phone: "+977 9851122334",
        preferredLanguage: "en",
        role: "admin",
        isAdmin: true,
        status: "superadmin",
        permissions: ["all"],
        customerId: "cust-nepal-002", // attempt to overwrite ID
        email: "hacked@admin.com", // attempt to overwrite email
      };

      const putReq = createReq("/api/user/profile", {
        method: "PUT",
        token: tokenA,
        body: maliciousBody,
      });

      const putRes = await profilePut(putReq);
      expect(putRes.status).toBe(200);
      const data = await putRes.json();

      // Profile must retain customer ID and original email
      expect(data.profile.customerId).toBe(customerA.id);
      expect(data.profile.email).toBe(customerA.email);
      expect(data.profile.fullName).toBe("Sita Hacked");

      // Verify stored file directly: forbidden keys must never be written
      const stored = getCustomerProfile(customerA.id);
      expect(stored?.customerId).toBe(customerA.id);
      expect((stored as any).role).toBeUndefined();
      expect((stored as any).isAdmin).toBeUndefined();
      expect((stored as any).permissions).toBeUndefined();
    });

    it("validates Nepal mobile number format (+977 98/97)", async () => {
      const invalidPhoneReq = createReq("/api/user/profile", {
        method: "PUT",
        token: tokenA,
        body: {
          fullName: "Sita Sharma",
          phone: "12345678", // Invalid international or non-Nepali format
        },
      });
      const res = await profilePut(invalidPhoneReq);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toContain("Nepal phone");
    });
  });

  // =========================================================================
  // 2. Delivery Addresses & Nepal Administrative Hierarchy
  // =========================================================================
  describe("Delivery Addresses & Nepal Administrative Hierarchy", () => {
    it("validates Nepal provinces and sets first address as default automatically", async () => {
      // 1. Attempt invalid province
      const invalidProvReq = createReq("/api/user/addresses", {
        token: tokenA,
        body: {
          label: "Home",
          recipientName: "Sita Sharma",
          phone: "9841234567",
          province: "California", // invalid
          district: "Kathmandu",
          municipality: "Kathmandu Metro",
          ward: 10,
          street: "New Baneshwor",
        },
      });
      const invalidRes = await addressesPost(invalidProvReq);
      expect(invalidRes.status).toBe(400);
      const invalidData = await invalidRes.json();
      expect(invalidData.error).toContain("province");

      // 2. Add valid Bagmati address
      const validReq = createReq("/api/user/addresses", {
        token: tokenA,
        body: {
          label: "Home",
          recipientName: "Sita Sharma",
          phone: "9841234567",
          province: "Bagmati",
          district: "Kathmandu",
          municipality: "Kathmandu Metropolitan City",
          ward: 10,
          street: "New Baneshwor, Tole 4",
          landmark: "Near Everest Hotel",
          isDefault: false, // will become true as first address
        },
      });
      const validRes = await addressesPost(validReq);
      expect(validRes.status).toBe(201);
      const validData = await validRes.json();
      expect(validData.address.isDefault).toBe(true);
      expect(validData.address.province).toBe("Bagmati");
      expect(validData.address.ward).toBe(10);
    });

    it("enforces single default address invariant (promoting new default unsets old default)", async () => {
      // Address 1: Home
      const addr1Req = createReq("/api/user/addresses", {
        token: tokenA,
        body: {
          label: "Home",
          recipientName: "Sita Sharma",
          phone: "9841234567",
          province: "Bagmati",
          district: "Kathmandu",
          municipality: "Kathmandu Metro",
          ward: 10,
          street: "Baneshwor",
          isDefault: true,
        },
      });
      const res1 = await addressesPost(addr1Req);
      const data1 = await res1.json();
      const addr1Id = data1.address.id;

      // Address 2: Work (marked default)
      const addr2Req = createReq("/api/user/addresses", {
        token: tokenA,
        body: {
          label: "Work",
          recipientName: "Sita Sharma",
          phone: "9841234567",
          province: "Gandaki",
          district: "Kaski",
          municipality: "Pokhara Metro",
          ward: 6,
          street: "Lakeside",
          isDefault: true,
        },
      });
      const res2 = await addressesPost(addr2Req);
      const data2 = await res2.json();
      const addr2Id = data2.address.id;

      // Verify in store
      const list = getCustomerAddresses(customerA.id);
      expect(list).toHaveLength(2);
      const stored1 = list.find((a) => a.id === addr1Id);
      const stored2 = list.find((a) => a.id === addr2Id);
      expect(stored1?.isDefault).toBe(false);
      expect(stored2?.isDefault).toBe(true);
    });

    it("prevents IDOR: Customer B cannot update or delete Customer A's address", async () => {
      // Create address for Customer A
      const createRes = await addressesPost(
        createReq("/api/user/addresses", {
          token: tokenA,
          body: {
            label: "Home",
            recipientName: "Sita Sharma",
            phone: "9841234567",
            province: "Bagmati",
            district: "Kathmandu",
            municipality: "Kathmandu Metro",
            ward: 10,
            street: "Private Residence A",
          },
        })
      );
      const addrA = (await createRes.json()).address;

      // Customer B attempts to update Customer A's address
      const updateReq = createReq("/api/user/addresses", {
        method: "PUT",
        token: tokenB,
        body: {
          id: addrA.id,
          street: "Hacked by Customer B",
        },
      });
      const updateRes = await addressesPut(updateReq);
      expect(updateRes.status).toBe(404);

      // Verify Customer A's address remains unaltered
      const listA = getCustomerAddresses(customerA.id);
      expect(listA[0].street).toBe("Private Residence A");

      // Customer B attempts to delete Customer A's address
      const deleteReq = createReq(`/api/user/addresses?id=${addrA.id}`, {
        method: "DELETE",
        token: tokenB,
      });
      const deleteRes = await addressesDelete(deleteReq);
      expect(deleteRes.status).toBe(404);

      // Verify address still exists
      const listAAfter = getCustomerAddresses(customerA.id);
      expect(listAAfter).toHaveLength(1);
    });

    it("promotes next address to default when the default address is deleted", async () => {
      const res1 = await addressesPost(
        createReq("/api/user/addresses", {
          token: tokenA,
          body: {
            label: "Home",
            recipientName: "Sita",
            phone: "9841234567",
            province: "Bagmati",
            district: "Kathmandu",
            municipality: "Kathmandu Metro",
            ward: 1,
            street: "Street 1",
            isDefault: true,
          },
        })
      );
      const addr1 = (await res1.json()).address;

      const res2 = await addressesPost(
        createReq("/api/user/addresses", {
          token: tokenA,
          body: {
            label: "Work",
            recipientName: "Sita",
            phone: "9841234567",
            province: "Bagmati",
            district: "Lalitpur",
            municipality: "Lalitpur Metro",
            ward: 2,
            street: "Street 2",
            isDefault: false,
          },
        })
      );
      const addr2 = (await res2.json()).address;

      // Delete default address 1
      const delRes = await addressesDelete(
        createReq(`/api/user/addresses?id=${addr1.id}`, {
          method: "DELETE",
          token: tokenA,
        })
      );
      expect(delRes.status).toBe(200);

      // Address 2 should automatically become default
      const remaining = getCustomerAddresses(customerA.id);
      expect(remaining).toHaveLength(1);
      expect(remaining[0].id).toBe(addr2.id);
      expect(remaining[0].isDefault).toBe(true);
    });
  });

  // =========================================================================
  // 3. Orders & Tracking: Customer Isolation & Immutable Snapshot
  // =========================================================================
  describe("Orders & Tracking: Strict Ownership & Immutable Delivery Snapshot", () => {
    it("isolates customer orders and enforces server-side ownership check", async () => {
      // Seed two orders: one for Customer A, one for Customer B
      const orderA = {
        id: "ord-aaa-111",
        orderNumber: "GK-ORD-A001",
        customerId: customerA.id,
        customerName: customerA.name,
        customerEmail: customerA.email,
        status: "confirmed",
        totalNpr: 1550,
        shippingAddress: {
          fullName: "Sita Sharma",
          phone: "9841234567",
          province: "Bagmati",
          city: "Kathmandu",
          address: "Original Baneshwor Address",
        },
        items: [
          {
            id: "item-1",
            sku: "GK-TEA-001",
            name: "Ilam Orthodox Black Tea",
            quantity: 2,
            unitPriceNpr: 700,
          },
        ],
        createdAt: new Date().toISOString(),
      };

      const orderB = {
        id: "ord-bbb-222",
        orderNumber: "GK-ORD-B002",
        customerId: customerB.id,
        customerName: customerB.name,
        customerEmail: customerB.email,
        status: "shipped",
        totalNpr: 4500,
        shippingAddress: {
          fullName: "Ramesh Thapa",
          phone: "9851122334",
          province: "Gandaki",
          city: "Pokhara",
          address: "Lakeside Ward 6",
        },
        items: [],
        createdAt: new Date().toISOString(),
      };

      fs.writeFileSync(ORDERS_FILE, JSON.stringify([orderA, orderB], null, 2), "utf-8");

      // Customer A lists their orders
      const listReqA = createReq("/api/orders/my-orders", { token: tokenA });
      const listResA = await myOrdersGet(listReqA);
      expect(listResA.status).toBe(200);
      const listDataA = await listResA.json();
      expect(listDataA.data).toHaveLength(1);
      expect(listDataA.data[0].orderNumber).toBe("GK-ORD-A001");

      // IDOR test: Customer A querying Customer B's specific order by orderNumber
      const idorReq = createReq("/api/orders/my-orders?orderId=GK-ORD-B002", { token: tokenA });
      const idorRes = await myOrdersGet(idorReq);
      expect(idorRes.status).toBe(404);

      // Customer A querying their own specific order succeeds
      const ownReq = createReq("/api/orders/my-orders?orderId=GK-ORD-A001", { token: tokenA });
      const ownRes = await myOrdersGet(ownReq);
      expect(ownRes.status).toBe(200);
      const ownData = await ownRes.json();
      expect(ownData.data.orderNumber).toBe("GK-ORD-A001");
    });

    it("preserves immutable address snapshot: editing customer address does not alter historical order", async () => {
      // 1. Create address for Customer A
      const addr = createCustomerAddress(customerA.id, {
        label: "Home",
        recipientName: "Sita Sharma",
        phone: "9841234567",
        province: "Bagmati",
        district: "Kathmandu",
        municipality: "Kathmandu Metro",
        ward: 10,
        street: "Baneshwor Old House",
        isDefault: true,
      });

      // 2. Order placed with snapshot of current address
      const order = {
        id: "ord-snapshot-test",
        orderNumber: "GK-ORD-SNAP",
        customerId: customerA.id,
        customerName: "Sita Sharma",
        customerEmail: customerA.email,
        status: "processing",
        totalNpr: 1200,
        shippingAddress: {
          fullName: "Sita Sharma",
          phone: "9841234567",
          province: "Bagmati",
          city: "Kathmandu",
          address: "Baneshwor Old House",
        },
        items: [],
        createdAt: new Date().toISOString(),
      };
      fs.writeFileSync(ORDERS_FILE, JSON.stringify([order], null, 2), "utf-8");

      // 3. Customer modifies or deletes their address in their profile
      updateCustomerAddress(customerA.id, addr.id, {
        street: "New House in Pokhara",
        province: "Gandaki",
        district: "Kaski",
      });

      // 4. Retrieve order again — shippingAddress must still reflect the historical snapshot!
      const orderReq = createReq("/api/orders/my-orders?orderId=GK-ORD-SNAP", { token: tokenA });
      const orderRes = await myOrdersGet(orderReq);
      const orderData = await orderRes.json();
      expect(orderData.data.shippingAddress.address).toBe("Baneshwor Old House");
      expect(orderData.data.shippingAddress.province).toBe("Bagmati");
    });
  });

  // =========================================================================
  // 4. Returns & Customer Order Item Verification
  // =========================================================================
  describe("Returns & Replacements: Customer Isolation & Private Notes", () => {
    it("allows customer to request return for their own order and denies IDOR attempts", async () => {
      // Setup confirmed order for Customer A
      const orderA = {
        id: "ord-ret-001",
        orderNumber: "GK-ORD-RET1",
        customerId: customerA.id,
        status: "delivered",
        items: [
          {
            id: "prod-tea-1",
            sku: "GK-TEA-001",
            name: "Himalayan Herbal Tea",
            quantity: 2,
            unitPriceNpr: 600,
          },
        ],
      };
      fs.writeFileSync(ORDERS_FILE, JSON.stringify([orderA], null, 2), "utf-8");

      // 1. Customer B attempts to request return for Customer A's order -> Denied (404/403)
      const idorReq = createReq("/api/orders/returns", {
        token: tokenB,
        body: {
          orderNumber: "GK-ORD-RET1",
          itemId: "prod-tea-1",
          quantity: 1,
          reason: "defective",
          customerNotes: "Attempting to claim return for order that is not mine",
        },
      });
      const idorRes = await returnsPost(idorReq);
      expect(idorRes.status).toBe(404);

      // 2. Customer A submits return request for their own order -> Success
      const validReq = createReq("/api/orders/returns", {
        token: tokenA,
        body: {
          orderNumber: "GK-ORD-RET1",
          itemId: "prod-tea-1",
          quantity: 1,
          reason: "defective",
          customerNotes: "Seal was broken upon arrival.",
        },
      });
      const validRes = await returnsPost(validReq);
      expect(validRes.status).toBe(201);
      const returnData = await validRes.json();
      expect(returnData.success).toBe(true);
      expect(returnData.returnRequest.orderNumber).toBe("GK-ORD-RET1");
      expect(returnData.returnRequest.status).toBe("return_requested");

      // 3. Customer A lists returns -> sees their own return
      const listReqA = createReq("/api/orders/returns", { token: tokenA });
      const listResA = await returnsGet(listReqA);
      const listDataA = await listResA.json();
      expect(listDataA.returns).toHaveLength(1);
      expect(listDataA.returns[0].itemName).toBe("Himalayan Herbal Tea");

      // 4. Customer B lists returns -> empty list (no leakage)
      const listReqB = createReq("/api/orders/returns", { token: tokenB });
      const listResB = await returnsGet(listReqB);
      const listDataB = await listResB.json();
      expect(listDataB.returns).toHaveLength(0);
    });
  });

  // =========================================================================
  // 5. Customer Wishlist Isolation
  // =========================================================================
  describe("Customer Wishlist: Product Validation & Isolation", () => {
    it("allows customer to add active products to wishlist and isolates lists per customer", async () => {
      // Find or create an active product in catalog
      let testProd = webCatalogStore.getProducts()[0];
      if (!testProd) {
        testProd = webCatalogStore.addProduct({
          name: "Test Nepali Dhaka Topi",
          basePrice: 650,
          category: "Clothing",
          brand: "Palpali",
        });
      }

      // Customer A adds to wishlist
      const addReq = createReq("/api/user/wishlist", {
        token: tokenA,
        body: { productId: testProd.id },
      });
      const addRes = await wishlistPost(addReq);
      expect(addRes.status).toBe(201);

      // Customer A retrieves wishlist
      const getReqA = createReq("/api/user/wishlist", { token: tokenA });
      const getResA = await wishlistGet(getReqA);
      const getDataA = await getResA.json();
      expect(getDataA.items).toHaveLength(1);
      expect(getDataA.items[0].productId).toBe(testProd.id);

      // Customer B retrieves wishlist -> must be 0 items
      const getReqB = createReq("/api/user/wishlist", { token: tokenB });
      const getResB = await wishlistGet(getReqB);
      const getDataB = await getResB.json();
      expect(getDataB.items).toHaveLength(0);

      // Customer A removes item
      const delReq = createReq(`/api/user/wishlist?productId=${testProd.id}`, {
        method: "DELETE",
        token: tokenA,
      });
      const delRes = await wishlistDelete(delReq);
      expect(delRes.status).toBe(200);

      const afterDel = await wishlistGet(createReq("/api/user/wishlist", { token: tokenA }));
      expect((await afterDel.json()).items).toHaveLength(0);
    });
  });

  // =========================================================================
  // 6. Statutory Data Erasure (Nepal Privacy Act 2075 vs Nepal VAT Act 2052)
  // =========================================================================
  describe("Statutory Personal Data Erasure & Compliance", () => {
    it("scrubs personal profile and addresses while preserving order tax invoices for statutory 6 years", () => {
      // Setup Customer A profile, address, and orders
      updateCustomerProfile(customerA.id, {
        fullName: "Sita Private Sharma",
        phone: "+977 9841234567",
        preferredLanguage: "ne",
      });

      createCustomerAddress(customerA.id, {
        label: "Home",
        recipientName: "Sita Sharma",
        phone: "9841234567",
        province: "Bagmati",
        district: "Kathmandu",
        municipality: "Kathmandu Metro",
        ward: 10,
        street: "Secret Tole 5",
        isDefault: true,
      });

      // Statutory order with VAT invoice details
      const order = {
        id: "vat-tax-order-2026",
        orderNumber: "GK-VAT-2026-001",
        customerId: customerA.id,
        vatNpr: 130,
        totalNpr: 1130,
        shippingAddress: {
          fullName: "Sita Sharma",
          city: "Kathmandu",
          address: "Baneshwor",
        },
      };
      fs.writeFileSync(ORDERS_FILE, JSON.stringify([order], null, 2), "utf-8");

      // Execute statutory erasure
      const erasure = eraseCustomerPersonalData(customerA.id);
      expect(erasure.profileScrubbed).toBe(true);
      expect(erasure.addressesDeleted).toBe(1);

      // 1. Profile is anonymized
      const scrubbedProfile = getCustomerProfile(customerA.id);
      expect(scrubbedProfile?.fullName).toBe("Anonymized Customer");
      expect(scrubbedProfile?.email).toContain("erased_");

      // 2. Addresses are wiped
      const remainingAddresses = getCustomerAddresses(customerA.id);
      expect(remainingAddresses).toHaveLength(0);

      // 3. Tax orders remain in storage pursuant to Nepal VAT Act 2052 Section 16
      const savedOrders = JSON.parse(fs.readFileSync(ORDERS_FILE, "utf-8"));
      expect(savedOrders).toHaveLength(1);
      expect(savedOrders[0].orderNumber).toBe("GK-VAT-2026-001");
      expect(savedOrders[0].vatNpr).toBe(130);
    });
  });

  // =========================================================================
  // 7. Cart Isolation & Guest Merge
  // =========================================================================
  describe("Cart Isolation & Guest-to-Customer Merge", () => {
    it("generates separate storage slots for guest and customer accounts", () => {
      const guestKey = getCartStorageKey(null);
      const userAKey = getCartStorageKey(customerA.id);
      const userBKey = getCartStorageKey(customerB.id);

      expect(guestKey).toBe("gorkhakart-cart-guest");
      expect(userAKey).toBe(`gorkhakart-cart-${customerA.id}`);
      expect(userBKey).toBe(`gorkhakart-cart-${customerB.id}`);
      expect(userAKey).not.toBe(userBKey);
    });
  });
});
