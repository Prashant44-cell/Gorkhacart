import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { isSupabaseConfigured, getSupabaseConfig, getSiteUrl } from "../config";
import { customerAuth } from "@/lib/customer-auth";
import { POST as forgotPasswordPost } from "@/app/api/auth/forgot-password/route";
import { POST as resetPasswordPost } from "@/app/api/auth/reset-password/route";
import { GET as authCallbackGet } from "@/app/auth/callback/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { GET as myOrdersGet } from "@/app/api/orders/my-orders/route";
import { GET as adminOrdersGet } from "@/app/api/admin/orders/route";
import {
  createSession,
  getCustomerSession,
  getAdminSession,
  adminSessionCookie,
  CUSTOMER_SESSION_COOKIE,
  ADMIN_SESSION_COOKIE,
} from "@/lib/session";
import * as serverModule from "../server";

function createReq(
  url: string,
  method = "GET",
  body?: unknown,
  cookies?: Record<string, string>,
  origin = "http://localhost:3000"
): NextRequest {
  const headers: Record<string, string> = {
    origin,
    "content-type": "application/json",
  };
  if (cookies) {
    headers["cookie"] = Object.entries(cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
  }
  return new NextRequest(`http://localhost:3000${url}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

describe("Supabase Authentication & Customer Account Suite", () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.SESSION_SECRET = "test-only-session-secret-at-least-32-characters";
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    process.env.ADMIN_EMAIL = "admin@gorkhakart.np";
    process.env.ADMIN_PASSWORD_HASH = "salt:scrypt_hex";
  });

  afterEach(() => {
    process.env = { ...origEnv };
  });

  // =========================================================================
  // 1. Configuration Validation & Truthful Reporting
  // =========================================================================
  describe("1. Supabase Configuration & Diagnostic Checks", () => {
    it("reports false when Supabase environment variables are missing", () => {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      expect(isSupabaseConfigured()).toBe(false);
      expect(() => getSupabaseConfig()).toThrow("Supabase credentials not configured");
    });

    it("reports false when URL is malformed", () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "not-a-valid-url";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "dummy-anon-key";
      expect(isSupabaseConfigured()).toBe(false);
    });

    it("reports true when valid URL and anon key are set", () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://gorkhakart.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy";
      expect(isSupabaseConfigured()).toBe(true);
      const config = getSupabaseConfig();
      expect(config.url).toBe("https://gorkhakart.supabase.co");
      expect(config.anonKey).toContain("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9");
      expect(config.siteUrl).toBe("http://localhost:3000");
    });
  });

  // =========================================================================
  // 2. Customer Registration via Supabase
  // =========================================================================
  describe("2. Customer Registration with Supabase Auth", () => {
    it("successfully registers customer and establishes session cookies", async () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://gorkhakart.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

      const mockSupabase = {
        auth: {
          signUp: vi.fn().mockResolvedValue({
            data: {
              user: {
                id: "sb-user-001",
                email: "aarav.shrestha@nepal.test",
                user_metadata: { name: "Aarav Shrestha", role: "customer" },
                identities: [{ id: "identity-001" }],
              },
              session: { access_token: "mock-access-token", refresh_token: "mock-refresh-token" },
            },
            error: null,
          }),
        },
      };

      vi.spyOn(serverModule, "createRouteClient").mockReturnValue({
        client: mockSupabase as any,
        outCookies: [
          { name: "sb-mock-auth-token", value: "token-val", options: { path: "/", httpOnly: true } },
        ],
      });

      const req = createReq("/api/auth/signup", "POST", {
        name: "Aarav Shrestha",
        email: "   Aarav.Shrestha@Nepal.Test   ",
        password: "ValidSecurePass123!",
      });

      const res = await customerAuth(req, "signup");
      expect(res.status).toBe(201);

      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.user.id).toBe("sb-user-001");
      expect(json.user.email).toBe("aarav.shrestha@nepal.test");
      expect(json.user.name).toBe("Aarav Shrestha");
      expect(json.user.role).toBe("customer");

      // Verify Supabase was called with normalized email and role stripped
      expect(mockSupabase.auth.signUp).toHaveBeenCalledWith({
        email: "aarav.shrestha@nepal.test",
        password: "ValidSecurePass123!",
        options: {
          data: { name: "Aarav Shrestha", role: "customer" },
          emailRedirectTo: "http://localhost:3000/auth/callback",
        },
      });

      // Verify cookies set: Supabase cookie AND local customer session cookie
      expect(res.cookies.get("sb-mock-auth-token")?.value).toBe("token-val");
      expect(res.cookies.get("gk_customer_session")?.value).toBeTruthy();
      expect(res.cookies.get("gk_session")?.value).toBeTruthy();
    });

    it("rejects duplicate email registration with HTTP 409 Conflict", async () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://gorkhakart.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

      const mockSupabase = {
        auth: {
          signUp: vi.fn().mockResolvedValue({
            data: {
              // Supabase returns empty identities array when email is already registered
              user: { id: "existing-user", email: "existing@nepal.test", identities: [] },
              session: null,
            },
            error: null,
          }),
        },
      };

      vi.spyOn(serverModule, "createRouteClient").mockReturnValue({
        client: mockSupabase as any,
        outCookies: [],
      });

      const req = createReq("/api/auth/signup", "POST", {
        name: "Duplicate User",
        email: "existing@nepal.test",
        password: "ValidPass123!",
      });

      const res = await customerAuth(req, "signup");
      expect(res.status).toBe(409);
      const json = await res.json();
      expect(json.error).toContain("already exists");
    });

    it("handles email confirmation required gracefully", async () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://gorkhakart.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

      const mockSupabase = {
        auth: {
          signUp: vi.fn().mockResolvedValue({
            data: {
              user: {
                id: "sb-user-confirm-01",
                email: "new.shopper@nepal.test",
                identities: [{ id: "identity-002" }],
              },
              session: null, // No session until email is confirmed
            },
            error: null,
          }),
        },
      };

      vi.spyOn(serverModule, "createRouteClient").mockReturnValue({
        client: mockSupabase as any,
        outCookies: [],
      });

      const req = createReq("/api/auth/signup", "POST", {
        name: "New Shopper",
        email: "new.shopper@nepal.test",
        password: "ValidPass123!",
      });

      const res = await customerAuth(req, "signup");
      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.requiresConfirmation).toBe(true);
      expect(json.message).toContain("check your email");
    });
  });

  // =========================================================================
  // 3. Customer Login via Supabase
  // =========================================================================
  describe("3. Customer Login with Supabase Auth", () => {
    it("successfully logs in customer with valid credentials", async () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://gorkhakart.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

      const mockSupabase = {
        auth: {
          signInWithPassword: vi.fn().mockResolvedValue({
            data: {
              user: {
                id: "sb-user-002",
                email: "prashant@nepal.test",
                user_metadata: { name: "Prashant Sharma" },
              },
              session: { access_token: "access-token-002" },
            },
            error: null,
          }),
        },
      };

      vi.spyOn(serverModule, "createRouteClient").mockReturnValue({
        client: mockSupabase as any,
        outCookies: [
          { name: "sb-auth-token", value: "valid-session", options: { path: "/", httpOnly: true } },
        ],
      });

      const req = createReq("/api/auth/login", "POST", {
        email: "  Prashant@Nepal.Test  ",
        password: "CorrectPassword123!",
      });

      const res = await customerAuth(req, "login");
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.user.id).toBe("sb-user-002");
      expect(json.user.name).toBe("Prashant Sharma");
      expect(json.user.role).toBe("customer");

      expect(res.cookies.get("sb-auth-token")?.value).toBe("valid-session");
      expect(res.cookies.get("gk_customer_session")?.value).toBeTruthy();
    });

    it("rejects invalid credentials with generic 401 error message", async () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://gorkhakart.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

      const mockSupabase = {
        auth: {
          signInWithPassword: vi.fn().mockResolvedValue({
            data: { user: null, session: null },
            error: { message: "Invalid login credentials", status: 400 },
          }),
        },
      };

      vi.spyOn(serverModule, "createRouteClient").mockReturnValue({
        client: mockSupabase as any,
        outCookies: [],
      });

      const req = createReq("/api/auth/login", "POST", {
        email: "anyone@nepal.test",
        password: "WrongPassword!",
      });

      const res = await customerAuth(req, "login");
      expect(res.status).toBe(401);
      const json = await res.json();
      expect(json.error).toBe("Invalid email or password");
    });
  });

  // =========================================================================
  // 4. Admin vs Customer Session Isolation & Coexistence
  // =========================================================================
  describe("4. Administrative Session Isolation & Coexistence", () => {
    it("customer login and logout NEVER invalidate or mutate admin session", async () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://gorkhakart.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

      // 1. Establish an admin session
      const { token: adminToken } = createSession({
        id: "store-owner-admin",
        name: "Admin Operator",
        email: "admin@gorkhakart.np",
        role: "admin",
      });

      // Verify admin session is valid
      const adminReq = createReq("/api/admin/orders", "GET", undefined, {
        [ADMIN_SESSION_COOKIE]: adminToken,
      });
      const adminSessionBefore = getAdminSession(adminReq);
      expect(adminSessionBefore?.role).toBe("admin");

      // 2. Mock customer login in same browser session
      const mockSupabase = {
        auth: {
          signInWithPassword: vi.fn().mockResolvedValue({
            data: {
              user: { id: "customer-123", email: "customer@nepal.test", user_metadata: { name: "Customer" } },
              session: { access_token: "cust-token" },
            },
            error: null,
          }),
          signOut: vi.fn().mockResolvedValue({ error: null }),
        },
      };

      vi.spyOn(serverModule, "createRouteClient").mockReturnValue({
        client: mockSupabase as any,
        outCookies: [],
      });

      const customerLoginReq = createReq("/api/auth/login", "POST", {
        email: "customer@nepal.test",
        password: "CustomerPass123!",
      }, {
        [ADMIN_SESSION_COOKIE]: adminToken, // Admin cookie present in browser headers
      });

      const loginRes = await customerAuth(customerLoginReq, "login");
      expect(loginRes.status).toBe(200);

      // Verify Admin session remains completely intact
      const adminSessionAfterLogin = getAdminSession(adminReq);
      expect(adminSessionAfterLogin?.role).toBe("admin");

      // 3. Customer logs out
      const customerLogoutReq = createReq("/api/auth/logout", "POST", {}, {
        [ADMIN_SESSION_COOKIE]: adminToken,
        [CUSTOMER_SESSION_COOKIE]: loginRes.cookies.get("gk_customer_session")!.value,
      });

      const logoutRes = await logoutPost(customerLogoutReq);
      expect(logoutRes.status).toBe(200);

      // Verify customer session is revoked, but admin session is STILL valid
      const customerSessionAfterLogout = getCustomerSession(customerLogoutReq);
      expect(customerSessionAfterLogout).toBeNull();

      const adminSessionAfterLogout = getAdminSession(adminReq);
      expect(adminSessionAfterLogout?.role).toBe("admin");
    });

    it("customer session is strictly forbidden from accessing Admin endpoints (403)", async () => {
      const { token: customerToken } = createSession({
        id: "customer-456",
        name: "Test Customer",
        email: "cust@nepal.test",
        role: "customer",
      });

      const req = createReq("/api/admin/orders", "GET", undefined, {
        [CUSTOMER_SESSION_COOKIE]: customerToken,
      });

      const res = await adminOrdersGet(req);
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.error).toContain("Administrator access is required");
    });
  });

  // =========================================================================
  // 5. Password Recovery Flow (Forgot Password & Reset Password)
  // =========================================================================
  describe("5. Password Recovery Workflow", () => {
    it("handles forgot-password by calling resetPasswordForEmail with PKCE callback", async () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://gorkhakart.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

      const mockSupabase = {
        auth: {
          resetPasswordForEmail: vi.fn().mockResolvedValue({ data: {}, error: null }),
        },
      };

      vi.spyOn(serverModule, "createRouteClient").mockReturnValue({
        client: mockSupabase as any,
        outCookies: [],
      });

      const req = createReq("/api/auth/forgot-password", "POST", {
        email: "customer.reset@nepal.test",
      });

      const res = await forgotPasswordPost(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.message).toContain("password reset instructions");

      expect(mockSupabase.auth.resetPasswordForEmail).toHaveBeenCalledWith(
        "customer.reset@nepal.test",
        { redirectTo: "http://localhost:3000/auth/callback?next=/reset-password" }
      );
    });

    it("handles reset-password by updating user password with validation", async () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://gorkhakart.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

      const mockSupabase = {
        auth: {
          getUser: vi.fn().mockResolvedValue({
            data: { user: { id: "user-reset-01", email: "user@test.np" } },
            error: null,
          }),
          updateUser: vi.fn().mockResolvedValue({
            data: { user: { id: "user-reset-01" } },
            error: null,
          }),
        },
      };

      vi.spyOn(serverModule, "createRouteClient").mockReturnValue({
        client: mockSupabase as any,
        outCookies: [],
      });

      // 5a. Rejects short password (< 8 chars)
      const shortReq = createReq("/api/auth/reset-password", "POST", { password: "short" });
      const shortRes = await resetPasswordPost(shortReq);
      expect(shortRes.status).toBe(400);

      // 5b. Successfully updates valid password
      const validReq = createReq("/api/auth/reset-password", "POST", { password: "NewStrongPassword123!" });
      const validRes = await resetPasswordPost(validReq);
      expect(validRes.status).toBe(200);
      const validData = await validRes.json();
      expect(validData.success).toBe(true);
      expect(mockSupabase.auth.updateUser).toHaveBeenCalledWith({ password: "NewStrongPassword123!" });
    });
  });

  // =========================================================================
  // 6. Supabase Auth Callback Route (/auth/callback)
  // =========================================================================
  describe("6. Supabase Auth Callback Exchange", () => {
    it("exchanges code for session and safely redirects to relative path", async () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://gorkhakart.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

      const mockSupabase = {
        auth: {
          exchangeCodeForSession: vi.fn().mockResolvedValue({
            data: {
              user: {
                id: "sb-cb-user",
                email: "callback@nepal.test",
                user_metadata: { name: "Callback User" },
              },
              session: { access_token: "token-cb" },
            },
            error: null,
          }),
        },
      };

      vi.spyOn(serverModule, "createRouteClient").mockReturnValue({
        client: mockSupabase as any,
        outCookies: [{ name: "sb-session", value: "active", options: { path: "/" } }],
      });

      // Safe relative next destination
      const req = createReq("/auth/callback?code=valid-auth-code&next=/profile", "GET");
      const res = await authCallbackGet(req);

      expect(res.status).toBe(307); // Next.js redirect
      expect(res.headers.get("location")).toBe("http://localhost:3000/profile");
      expect(res.cookies.get("gk_customer_session")).toBeDefined();
    });

    it("prevents open redirect attacks by sanitizing next destination", async () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://gorkhakart.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

      const mockSupabase = {
        auth: {
          exchangeCodeForSession: vi.fn().mockResolvedValue({
            data: {
              user: { id: "sb-cb-user2", email: "cb2@nepal.test" },
              session: { access_token: "token" },
            },
            error: null,
          }),
        },
      };

      vi.spyOn(serverModule, "createRouteClient").mockReturnValue({
        client: mockSupabase as any,
        outCookies: [],
      });

      // Malicious external URL in next parameter
      const req = createReq("/auth/callback?code=valid-code&next=https://malicious-site.com/steal", "GET");
      const res = await authCallbackGet(req);

      expect(res.status).toBe(307);
      // Fallback destination is /profile, open redirect blocked!
      expect(res.headers.get("location")).toBe("http://localhost:3000/profile");
    });
  });

  // =========================================================================
  // 7. Order Isolation Across Two Customer Accounts
  // =========================================================================
  describe("7. Customer Order Isolation", () => {
    it("customer can only view their own orders via /api/orders/my-orders", async () => {
      const { token: customerAToken } = createSession({
        id: "customer-uuid-A",
        name: "Customer A",
        email: "customerA@nepal.test",
        role: "customer",
      });

      const { token: customerBToken } = createSession({
        id: "customer-uuid-B",
        name: "Customer B",
        email: "customerB@nepal.test",
        role: "customer",
      });

      // Customer A query
      const reqA = createReq("/api/orders/my-orders", "GET", undefined, {
        [CUSTOMER_SESSION_COOKIE]: customerAToken,
      });
      const resA = await myOrdersGet(reqA);
      expect(resA.status).toBe(200);
      const dataA = await resA.json();
      expect(dataA.success).toBe(true);
      // All returned orders match Customer A's ID
      dataA.data.forEach((o: any) => {
        expect(o.customerId).toBe("customer-uuid-A");
      });

      // Customer B query
      const reqB = createReq("/api/orders/my-orders", "GET", undefined, {
        [CUSTOMER_SESSION_COOKIE]: customerBToken,
      });
      const resB = await myOrdersGet(reqB);
      expect(resB.status).toBe(200);
      const dataB = await resB.json();
      expect(dataB.success).toBe(true);
      dataB.data.forEach((o: any) => {
        expect(o.customerId).toBe("customer-uuid-B");
      });
    });
  });
});
