import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { scryptSync } from "node:crypto";
import {
  createSession,
  getSession,
  getCustomerSession,
  getAdminSession,
  revokeCustomerSession,
  revokeAdminSession,
  getAdminPasswordFingerprint,
  customerSessionCookie,
  adminSessionCookie,
  CUSTOMER_SESSION_COOKIE,
  ADMIN_SESSION_COOKIE,
  LEGACY_SESSION_COOKIE,
} from "@/lib/session";
import { getEdgeAdminSessionRole, getEdgeCustomerSessionRole, getEdgeSessionRole } from "@/lib/edge-session";
import { proxy } from "@/proxy";
import { GET as getAuthSession } from "@/app/api/auth/session/route";
import { GET as getAdminSessionRoute } from "@/app/api/admin/session/route";
import { POST as customerLogout } from "@/app/api/auth/logout/route";
import { POST as adminLogout } from "@/app/api/admin/logout/route";
import { GET as adminOrdersGet } from "@/app/api/admin/orders/route";
import { GET as customerOrdersGet } from "@/app/api/orders/my-orders/route";
import { useAuthStore } from "@/store/authStore";
import { useAdminAuthStore } from "@/store/adminAuthStore";
import { useCartStore, getCartStorageKey } from "@/store/cart-store";

describe("Complete Customer & Administrator Authentication Isolation Suite", () => {
  const originalEnv = { ...process.env };
  const salt = "4a1f8b2c9e3d5a7f1b2c3d4e5f6a7b8c";
  const adminPassword = "SecureAdminPass2026!";
  const derivedHash = scryptSync(adminPassword, salt, 64).toString("hex");

  beforeEach(() => {
    process.env.SESSION_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    process.env.ADMIN_EMAIL = "admin@gorkhakart.np";
    process.env.ADMIN_PASSWORD_HASH = `${salt}:${derivedHash}`;

    // Reset Zustand stores
    useAuthStore.setState({ user: null, ready: false });
    useAdminAuthStore.setState({ user: null, ready: false });
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  function createReq(
    url: string,
    options: {
      method?: string;
      cookies?: Record<string, string>;
      body?: any;
      origin?: string;
    } = {}
  ): NextRequest {
    const origin = options.origin || "http://localhost:3000";
    const method = options.method || (options.body ? "POST" : "GET");
    const headers = new Headers();
    headers.set("origin", origin);
    if (options.body) headers.set("content-type", "application/json");
    if (options.cookies) {
      const cookieHeader = Object.entries(options.cookies)
        .map(([k, v]) => `${k}=${v}`)
        .join("; ");
      headers.set("cookie", cookieHeader);
    }
    return new NextRequest(new URL(url, origin), {
      method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  }

  // =========================================================================
  // Scenario 1: Customer-only sign-in
  // =========================================================================
  it("1. Customer-only sign-in: sets gk_customer_session, leaves admin absent, guards admin paths", async () => {
    const { token: customerToken } = createSession({
      id: "cust-001",
      name: "Sita Sharma",
      email: "sita@nepal.test",
      role: "customer",
    });

    const cookieObj = customerSessionCookie(customerToken);
    expect(cookieObj.name).toBe(CUSTOMER_SESSION_COOKIE);
    expect(cookieObj.value).toBe(customerToken);
    expect(cookieObj.httpOnly).toBe(true);

    const req = createReq("/", { cookies: { [CUSTOMER_SESSION_COOKIE]: customerToken } });

    // Storefront session endpoint returns customer identity
    const sessionRes = await getAuthSession(req);
    const sessionData = await sessionRes.json();
    expect(sessionData.user).not.toBeNull();
    expect(sessionData.user.id).toBe("cust-001");
    expect(sessionData.user.role).toBe("customer");

    // Admin session endpoint returns null
    const adminSessionRes = await getAdminSessionRoute(req);
    const adminSessionData = await adminSessionRes.json();
    expect(adminSessionData.user).toBeNull();

    // Edge proxy strictly denies customer from admin portal and admin APIs
    const adminPageReq = createReq("/admin", { cookies: { [CUSTOMER_SESSION_COOKIE]: customerToken } });
    const adminPageRes = proxy(adminPageReq);
    expect(adminPageRes.status).toBe(307);
    expect(adminPageRes.headers.get("location")).toContain("/admin-login");

    const adminApiReq = createReq("/api/admin/orders", { cookies: { [CUSTOMER_SESSION_COOKIE]: customerToken } });
    const adminApiRes = proxy(adminApiReq);
    expect(adminApiRes.status).toBe(403);

    // Direct admin orders endpoint rejects customer
    const directOrdersRes = await adminOrdersGet(adminApiReq);
    expect(directOrdersRes.status).toBe(403);
  });

  // =========================================================================
  // Scenario 2: Admin-only sign-in
  // =========================================================================
  it("2. Admin-only sign-in: sets gk_admin_session, leaves customer absent, cannot access customer APIs", async () => {
    const pwdHash = getAdminPasswordFingerprint();
    const { token: adminToken } = createSession({
      id: "store-admin",
      name: "Administrator",
      email: "admin@gorkhakart.np",
      role: "admin",
      pwdHash,
    });

    const cookieObj = adminSessionCookie(adminToken);
    expect(cookieObj.name).toBe(ADMIN_SESSION_COOKIE);
    expect(cookieObj.value).toBe(adminToken);
    // Admin authentication is browser-session scoped and must not survive browser restart.
    expect("maxAge" in cookieObj).toBe(false);

    const req = createReq("/admin", { cookies: { [ADMIN_SESSION_COOKIE]: adminToken } });

    // Storefront session endpoint returns null (never leaks admin identity to public UI)
    const sessionRes = await getAuthSession(req);
    const sessionData = await sessionRes.json();
    expect(sessionData.user).toBeNull();

    // Admin session endpoint returns admin user
    const adminSessionRes = await getAdminSessionRoute(req);
    const adminSessionData = await adminSessionRes.json();
    expect(adminSessionData.user).not.toBeNull();
    expect(adminSessionData.user.id).toBe("store-admin");
    expect(adminSessionData.user.role).toBe("admin");

    // Edge proxy allows admin access to /admin and /api/admin/*
    const proxyPageRes = proxy(req);
    expect(proxyPageRes.status).toBe(200);

    const proxyApiReq = createReq("/api/admin/orders", { cookies: { [ADMIN_SESSION_COOKIE]: adminToken } });
    const proxyApiRes = proxy(proxyApiReq);
    expect(proxyApiRes.status).toBe(200);

    // Customer order history API strictly rejects admin
    const customerOrdersReq = createReq("/api/orders/my-orders", { cookies: { [ADMIN_SESSION_COOKIE]: adminToken } });
    const customerOrdersRes = await customerOrdersGet(customerOrdersReq);
    expect(customerOrdersRes.status).toBe(401);
  });

  // =========================================================================
  // Scenario 3: Dual simultaneous login (different emails)
  // =========================================================================
  it("3. Dual simultaneous login (different emails): both sessions live concurrently without interference", async () => {
    const { token: customerToken } = createSession({
      id: "cust-002",
      name: "Bikash Thapa",
      email: "bikash@nepal.test",
      role: "customer",
    });

    const { token: adminToken } = createSession({
      id: "store-admin",
      name: "Administrator",
      email: "admin@gorkhakart.np",
      role: "admin",
      pwdHash: getAdminPasswordFingerprint(),
    });

    const dualCookies = {
      [CUSTOMER_SESSION_COOKIE]: customerToken,
      [ADMIN_SESSION_COOKIE]: adminToken,
    };

    // Storefront session resolves ONLY to Customer
    const storefrontReq = createReq("/", { cookies: dualCookies });
    const storefrontRes = await getAuthSession(storefrontReq);
    const storefrontData = await storefrontRes.json();
    expect(storefrontData.user.id).toBe("cust-002");
    expect(storefrontData.user.email).toBe("bikash@nepal.test");
    expect(storefrontData.user.role).toBe("customer");

    // Admin portal session resolves ONLY to Administrator
    const adminReq = createReq("/admin", { cookies: dualCookies });
    const adminRes = await getAdminSessionRoute(adminReq);
    const adminData = await adminRes.json();
    expect(adminData.user.id).toBe("store-admin");
    expect(adminData.user.email).toBe("admin@gorkhakart.np");
    expect(adminData.user.role).toBe("admin");

    // Edge proxy grants /admin access via admin session
    expect(proxy(adminReq).status).toBe(200);

    // Customer API grants access via customer session
    const customerApiReq = createReq("/api/orders/my-orders", { cookies: dualCookies });
    const customerApiRes = await customerOrdersGet(customerApiReq);
    expect(customerApiRes.status).toBe(200);

    // Admin API grants access via admin session
    const adminApiReq = createReq("/api/admin/orders", { cookies: dualCookies });
    const adminApiRes = await adminOrdersGet(adminApiReq);
    expect(adminApiRes.status).toBe(200);
  });

  // =========================================================================
  // Scenario 4: Dual simultaneous login (same email)
  // =========================================================================
  it("4. Dual simultaneous login (same email): isolates identity & permissions when operator also shops", async () => {
    const sharedEmail = "admin@gorkhakart.np";

    // Operator has a personal customer account
    const { token: customerToken } = createSession({
      id: "cust-operator-personal",
      name: "Admin Personal Buyer",
      email: sharedEmail,
      role: "customer",
    });

    // Operator is also logged into Admin management
    const { token: adminToken } = createSession({
      id: "store-admin",
      name: "Administrator",
      email: sharedEmail,
      role: "admin",
      pwdHash: getAdminPasswordFingerprint(),
    });

    const dualCookies = {
      [CUSTOMER_SESSION_COOKIE]: customerToken,
      [ADMIN_SESSION_COOKIE]: adminToken,
    };

    // Storefront session returns personal customer ID
    const customerReq = createReq("/", { cookies: dualCookies });
    const customerRes = await getAuthSession(customerReq);
    const customerData = await customerRes.json();
    expect(customerData.user.id).toBe("cust-operator-personal");
    expect(customerData.user.role).toBe("customer");

    // Admin session returns store-admin ID
    const adminReq = createReq("/admin", { cookies: dualCookies });
    const adminRes = await getAdminSessionRoute(adminReq);
    const adminData = await adminRes.json();
    expect(adminData.user.id).toBe("store-admin");
    expect(adminData.user.role).toBe("admin");

    // Customer getter specifically returns customer session
    const custSession = getCustomerSession(customerReq);
    expect(custSession?.id).toBe("cust-operator-personal");

    // Admin getter specifically returns admin session
    const admSession = getAdminSession(adminReq);
    expect(admSession?.id).toBe("store-admin");
  });

  it("does not allow an admin cookie to authenticate storefront session APIs", () => {
    const { token: adminToken } = createSession({
      id: "store-admin",
      name: "Administrator",
      email: "admin@gorkhakart.np",
      role: "admin",
      pwdHash: getAdminPasswordFingerprint(),
    });
    const storefrontRequest = createReq("/api/auth/session", {
      cookies: { [ADMIN_SESSION_COOKIE]: adminToken },
    });
    expect(getSession(storefrontRequest)).toBeNull();
    expect(getCustomerSession(storefrontRequest)).toBeNull();
  });

  // =========================================================================
  // Scenario 5: Independent logout (Admin first, then Customer)
  // =========================================================================
  it("5. Independent logout (Admin first, then Customer): revoking admin leaves customer intact", async () => {
    const { token: customerToken } = createSession({
      id: "cust-005",
      name: "Deepak Giri",
      email: "deepak@nepal.test",
      role: "customer",
    });

    const { token: adminToken } = createSession({
      id: "store-admin",
      name: "Administrator",
      email: "admin@gorkhakart.np",
      role: "admin",
      pwdHash: getAdminPasswordFingerprint(),
    });

    const initialCookies = {
      [CUSTOMER_SESSION_COOKIE]: customerToken,
      [ADMIN_SESSION_COOKIE]: adminToken,
    };

    // 1. Admin logs out via /api/admin/logout
    const adminLogoutReq = createReq("/api/admin/logout", {
      method: "POST",
      cookies: initialCookies,
    });
    const adminLogoutRes = await adminLogout(adminLogoutReq);
    expect(adminLogoutRes.status).toBe(200);

    // Verify admin cookie is cleared (maxAge: 0)
    const adminClearedCookie = adminLogoutRes.cookies.get(ADMIN_SESSION_COOKIE);
    expect(adminClearedCookie?.maxAge).toBe(0);

    // 2. Admin session is now revoked
    const afterAdminLogoutCookies = {
      [CUSTOMER_SESSION_COOKIE]: customerToken,
      [ADMIN_SESSION_COOKIE]: adminToken, // token is now in revoked directory on disk
    };
    const checkAdminReq = createReq("/admin", { cookies: afterAdminLogoutCookies });
    expect(getAdminSession(checkAdminReq)).toBeNull();

    // 3. Customer session remains COMPLETELY ACTIVE
    const checkCustReq = createReq("/", { cookies: afterAdminLogoutCookies });
    const custRes = await getAuthSession(checkCustReq);
    const custData = await custRes.json();
    expect(custData.user).not.toBeNull();
    expect(custData.user.id).toBe("cust-005");
    expect(getCustomerSession(checkCustReq)?.id).toBe("cust-005");

    // 4. Finally, Customer logs out via /api/auth/logout
    const custLogoutReq = createReq("/api/auth/logout", {
      method: "POST",
      cookies: afterAdminLogoutCookies,
    });
    const custLogoutRes = await customerLogout(custLogoutReq);
    expect(custLogoutRes.status).toBe(200);

    const custClearedCookie = custLogoutRes.cookies.get(CUSTOMER_SESSION_COOKIE);
    expect(custClearedCookie?.maxAge).toBe(0);

    // Now customer is also revoked
    expect(getCustomerSession(checkCustReq)).toBeNull();
  });

  // =========================================================================
  // Scenario 6: Independent logout (Customer first, then Admin)
  // =========================================================================
  it("6. Independent logout (Customer first, then Admin): revoking customer leaves admin intact", async () => {
    const { token: customerToken } = createSession({
      id: "cust-006",
      name: "Sunita Tamang",
      email: "sunita@nepal.test",
      role: "customer",
    });

    const { token: adminToken } = createSession({
      id: "store-admin",
      name: "Administrator",
      email: "admin@gorkhakart.np",
      role: "admin",
      pwdHash: getAdminPasswordFingerprint(),
    });

    const initialCookies = {
      [CUSTOMER_SESSION_COOKIE]: customerToken,
      [ADMIN_SESSION_COOKIE]: adminToken,
    };

    // 1. Customer logs out via /api/auth/logout
    const custLogoutReq = createReq("/api/auth/logout", {
      method: "POST",
      cookies: initialCookies,
    });
    const custLogoutRes = await customerLogout(custLogoutReq);
    expect(custLogoutRes.status).toBe(200);

    const afterCustLogoutCookies = {
      [CUSTOMER_SESSION_COOKIE]: customerToken, // now revoked
      [ADMIN_SESSION_COOKIE]: adminToken,
    };

    // 2. Customer session is now revoked
    const checkCustReq = createReq("/", { cookies: afterCustLogoutCookies });
    expect(getCustomerSession(checkCustReq)).toBeNull();
    const custRes = await getAuthSession(checkCustReq);
    expect((await custRes.json()).user).toBeNull();

    // 3. Admin session remains FULLY VALID and authorized
    const checkAdminReq = createReq("/admin", { cookies: afterCustLogoutCookies });
    const adminSession = getAdminSession(checkAdminReq);
    expect(adminSession).not.toBeNull();
    expect(adminSession?.id).toBe("store-admin");
    expect(proxy(checkAdminReq).status).toBe(200);

    // 4. Finally, Admin logs out
    const adminLogoutReq = createReq("/api/admin/logout", {
      method: "POST",
      cookies: afterCustLogoutCookies,
    });
    const adminLogoutRes = await adminLogout(adminLogoutReq);
    expect(adminLogoutRes.status).toBe(200);
    expect(getAdminSession(checkAdminReq)).toBeNull();
  });

  // =========================================================================
  // Scenario 7: Admin password change immediate revocation
  // =========================================================================
  it("7. Admin password change immediate revocation: rotating hash invalidates admin without touching customer", async () => {
    // Current password hash is set in beforeEach
    const initialFingerprint = getAdminPasswordFingerprint();
    const { token: adminToken } = createSession({
      id: "store-admin",
      name: "Administrator",
      email: "admin@gorkhakart.np",
      role: "admin",
      pwdHash: initialFingerprint,
    });

    const { token: customerToken } = createSession({
      id: "cust-007",
      name: "Pooja Gurung",
      email: "pooja@nepal.test",
      role: "customer",
    });

    const req = createReq("/admin", {
      cookies: {
        [ADMIN_SESSION_COOKIE]: adminToken,
        [CUSTOMER_SESSION_COOKIE]: customerToken,
      },
    });

    // Initially valid
    expect(getAdminSession(req)).not.toBeNull();
    expect(proxy(req).status).toBe(200);
    expect(getCustomerSession(req)).not.toBeNull();

    // Operator rotates ADMIN_PASSWORD_HASH in environment
    const newSalt = "9b8a7c6d5e4f3a2b1c0d9e8f7a6b5c4d";
    const newPassword = "NewRotatedPassword2026!";
    const newHash = scryptSync(newPassword, newSalt, 64).toString("hex");
    process.env.ADMIN_PASSWORD_HASH = `${newSalt}:${newHash}`;

    // Fingerprint has changed
    const newFingerprint = getAdminPasswordFingerprint();
    expect(newFingerprint).not.toBe(initialFingerprint);

    // Admin session verification now FAILS IMMEDIATELY without needing disk file revocation!
    expect(getAdminSession(req)).toBeNull();
    expect(getEdgeAdminSessionRole(req)).toBeNull();

    // Edge proxy immediately blocks old token
    const blockedProxyRes = proxy(req);
    expect(blockedProxyRes.status).toBe(307);
    expect(blockedProxyRes.headers.get("location")).toContain("/admin-login");

    // Admin API endpoint immediately rejects old token
    const blockedApiReq = createReq("/api/admin/orders", {
      cookies: { [ADMIN_SESSION_COOKIE]: adminToken },
    });
    expect(proxy(blockedApiReq).status).toBe(403);
    const blockedApiRes = await adminOrdersGet(blockedApiReq);
    expect(blockedApiRes.status).toBe(403);

    // CRITICAL: Customer session remains 100% unaffected by admin password rotation!
    expect(getCustomerSession(req)?.id).toBe("cust-007");
    const custSessionRes = await getAuthSession(req);
    expect((await custSessionRes.json()).user.id).toBe("cust-007");
  });

  // =========================================================================
  // Scenario 8: Unauthorized customer access to admin pages & APIs
  // =========================================================================
  it("8. Unauthorized customer access to admin pages and APIs: strictly rejected", async () => {
    const { token: customerToken } = createSession({
      id: "cust-adversary",
      name: "Curious Customer",
      email: "curious@nepal.test",
      role: "customer",
    });

    // Attempting /admin page redirect
    const pageReq = createReq("/admin", { cookies: { [CUSTOMER_SESSION_COOKIE]: customerToken } });
    const pageRes = proxy(pageReq);
    expect(pageRes.status).toBe(307);
    expect(pageRes.headers.get("location")).toContain("/admin-login");

    // Attempting /admin/products subpath redirect
    const subpageReq = createReq("/admin/products", { cookies: { [CUSTOMER_SESSION_COOKIE]: customerToken } });
    const subpageRes = proxy(subpageReq);
    expect(subpageRes.status).toBe(307);
    expect(subpageRes.headers.get("location")).toContain("/admin-login");

    // Attempting /api/admin/orders
    const apiReq = createReq("/api/admin/orders", { cookies: { [CUSTOMER_SESSION_COOKIE]: customerToken } });
    const apiRes = proxy(apiReq);
    expect(apiRes.status).toBe(403);
    const apiData = await apiRes.json();
    expect(apiData.error).toBe("Administrator authorization required.");

    // Even if attacker attempts to set gk_admin_session to customer token
    const spoofedReq = createReq("/admin", { cookies: { [ADMIN_SESSION_COOKIE]: customerToken } });
    expect(getAdminSession(spoofedReq)).toBeNull();
    expect(proxy(spoofedReq).status).toBe(307);
  });

  // =========================================================================
  // Scenario 9: Cart preservation across admin operations
  // =========================================================================
  it("9. Cart preservation across admin operations: admin auth never touches cart stores or keys", async () => {
    // 1. Simulate guest items in localStorage
    const guestItems = [
      { id: "honey-01", name: "Organic Honey", price: 600, quantity: 2 },
      { id: "tea-02", name: "Ilam Orthodox Tea", price: 350, quantity: 1 },
    ];
    const guestKey = getCartStorageKey(null);
    localStorage.setItem(guestKey, JSON.stringify({ items: guestItems }));

    // 2. Simulate logged-in customer cart
    const custKey = getCartStorageKey("cust-buyer-99");
    const custItems = [{ id: "spices-03", name: "Timur Pepper", price: 250, quantity: 3 }];
    localStorage.setItem(custKey, JSON.stringify({ items: custItems }));

    // 3. Admin logs in via useAdminAuthStore
    useAdminAuthStore.getState().setAuth({
      id: "store-admin",
      name: "Administrator",
      email: "admin@gorkhakart.np",
      role: "admin",
    });

    // 4. Admin store refreshed
    vi.spyOn(global, "fetch").mockImplementation(async (url: any) => {
      if (String(url).includes("/api/admin/session")) {
        return new Response(
          JSON.stringify({
            user: { id: "store-admin", name: "Administrator", email: "admin@gorkhakart.np", role: "admin" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response("{}", { status: 404 });
    });

    await useAdminAuthStore.getState().refresh();
    expect(useAdminAuthStore.getState().user?.id).toBe("store-admin");

    // Guest cart and customer cart are completely intact!
    const restoredGuestCart = JSON.parse(localStorage.getItem(guestKey) || "{}");
    expect(restoredGuestCart.items).toHaveLength(2);
    expect(restoredGuestCart.items[0].id).toBe("honey-01");

    const restoredCustCart = JSON.parse(localStorage.getItem(custKey) || "{}");
    expect(restoredCustCart.items).toHaveLength(1);
    expect(restoredCustCart.items[0].id).toBe("spices-03");

    // 5. Admin logs out
    const assignSpy = vi.fn();
    Object.defineProperty(window, "location", {
      value: { assign: assignSpy },
      writable: true,
    });

    await useAdminAuthStore.getState().logout();
    expect(useAdminAuthStore.getState().user).toBeNull();
    expect(assignSpy).toHaveBeenCalledWith("/admin-login");

    // Cart storage remains 100% intact after admin logout
    const postLogoutGuestCart = JSON.parse(localStorage.getItem(guestKey) || "{}");
    expect(postLogoutGuestCart.items).toHaveLength(2);

    // No admin cart key was ever created
    expect(localStorage.getItem(getCartStorageKey("store-admin"))).toBeNull();
  });

  // =========================================================================
  // Scenario 10: Multi-tab concurrency
  // =========================================================================
  it("10. Multi-tab concurrency: Tab 1 customer session is never corrupted by Tab 2 admin activity", async () => {
    // Tab 1: Customer has active session in useAuthStore
    const customerUser = {
      id: "cust-tab-1",
      name: "Anil Karki",
      email: "anil@nepal.test",
      role: "customer",
    };
    useAuthStore.getState().setAuth(undefined, customerUser);
    expect(useAuthStore.getState().user?.id).toBe("cust-tab-1");

    // Tab 2: Admin signs in via useAdminAuthStore
    useAdminAuthStore.getState().setAuth({
      id: "store-admin",
      name: "Administrator",
      email: "admin@gorkhakart.np",
      role: "admin",
    });
    expect(useAdminAuthStore.getState().user?.id).toBe("store-admin");

    // Tab 1 gains focus -> SessionProvider triggers useAuthStore.refresh()
    vi.spyOn(global, "fetch").mockImplementation(async (url: any) => {
      if (String(url).includes("/api/auth/session")) {
        // /api/auth/session only returns customer session
        return new Response(
          JSON.stringify({ user: customerUser }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response("{}", { status: 404 });
    });

    await useAuthStore.getState().refresh();

    // Tab 1 customer user remains strictly Anil Karki, never Administrator!
    expect(useAuthStore.getState().user?.id).toBe("cust-tab-1");
    expect(useAuthStore.getState().user?.name).toBe("Anil Karki");
    expect(useAuthStore.getState().user?.role).toBe("customer");

    // useAdminAuthStore user remains strictly Administrator
    expect(useAdminAuthStore.getState().user?.id).toBe("store-admin");
    expect(useAdminAuthStore.getState().user?.role).toBe("admin");
  });
});
