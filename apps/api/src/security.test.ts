import { beforeEach, afterAll, describe, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
const requireWeb = createRequire(path.resolve("../web/package.json"));
const { NextRequest } = requireWeb("next/server");
import { createSession, getSession, requireSession, revokeSession } from "../../web/src/lib/session";
import { customerAuth } from "../../web/src/lib/customer-auth";
import { POST as adminLogin } from "../../web/src/app/api/auth/admin/login/route";
import { GET as myOrders } from "../../web/src/app/api/orders/my-orders/route";
import { GET as track } from "../../web/src/app/api/orders/track/route";
import { GET as googleCallback } from "../../web/src/app/api/auth/google/callback/route";
import { proxy } from "../../web/src/proxy";
import { scryptSync } from "node:crypto";
const directory = mkdtempSync(path.join(tmpdir(), "gk-security-"));
const user = { id: "customer-a", name: "Customer A", email: "a@example.com", role: "customer" as const };
function request(url: string, token?: string, body?: unknown, origin = "http://localhost:3000") {
  return new NextRequest("http://localhost:3000" + url, { method: body === undefined ? "GET" : "POST",
    headers: { ...(token ? { cookie: "gk_session=" + token } : {}), origin, "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}
beforeEach(() => {
  vi.restoreAllMocks();
  process.env.SESSION_SECRET = "test-only-session-secret-at-least-32-characters";
  process.env.PRIVATE_DATA_DIR = directory;
  process.env.ADMIN_EMAIL = "admin@example.com";
  process.env.API_URL = "http://localhost:4000";
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
});
afterAll(() => { rmSync(directory, { recursive: true, force: true }); });
describe("session boundary", () => {
  it("encrypts customer details and authenticates the issued session", () => {
    const { token } = createSession(user);
    expect(token).not.toContain(user.email);
    expect(getSession(request("/", token))?.id).toBe(user.id);
  });
  it("rejects tampering and malformed tokens", () => {
    const { token } = createSession(user);
    expect(getSession(request("/", "wrong." + token))).toBeNull();
    const tamperedChar = token[10] === "x" ? "y" : "x";
    expect(getSession(request("/", token.slice(0, 10) + tamperedChar + token.slice(11)))).toBeNull();
  });
  it("rejects expired sessions", () => {
    vi.useFakeTimers(); const { token } = createSession(user);
    vi.advanceTimersByTime(9 * 60 * 60 * 1000);
    expect(getSession(request("/", token))).toBeNull(); vi.useRealTimers();
  });
  it("revokes a copied cookie after logout", () => {
    const { token } = createSession(user); const req = request("/", token);
    revokeSession(req); expect(getSession(req)).toBeNull();
  });
  it("denies customers administrative roles and cross-origin writes", () => {
    const { token } = createSession(user);
    expect(requireSession(request("/", token), ["admin"])).toBeNull();
    expect(requireSession(request("/", token, {}, "https://attacker.example"), ["customer"])).toBeNull();
  });
  it("blocks admin pages/APIs and seller access", () => {
    const { token } = createSession(user);
    expect(proxy(request("/api/admin/database", token)).status).toBe(403);
    expect(proxy(request("/admin/products", token)).status).toBe(307);
    expect(proxy(request("/seller/add-item", token)).status).toBe(404);
    expect(proxy(request("/api/sellers", token)).status).toBe(404);
    const admin = createSession({ ...user, email: "admin@example.com", role: "admin" }).token;
    expect(proxy(request("/admin/products", admin)).headers.get("x-middleware-next")).toBe("1");
  });
});
describe("password authentication fails closed", () => {
  it.each([401, 503])("never issues a session on upstream %s", async status => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status })));
    const response = await customerAuth(request("/api/auth/login", undefined, { email: user.email, password: "wrong" }), "login");
    expect(response.status).toBe(status); expect(response.headers.get("set-cookie")).toBeNull();
    vi.unstubAllGlobals();
  });
  it("never invents a user when the backend is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const response = await customerAuth(request("/api/auth/signup", undefined, { name: "A User", email: user.email, password: "test-password" }), "signup");
    expect(response.status).toBe(503); expect(response.headers.get("set-cookie")).toBeNull(); vi.unstubAllGlobals();
  });
  it("only accepts verified customer roles and hides tokens from JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ user, token: "backend-secret" }))));
    const response = await customerAuth(request("/api/auth/login", undefined, { email: user.email, password: "valid-password" }), "login");
    expect(response.status).toBe(200); expect(await response.json()).not.toHaveProperty("token");
    expect(response.headers.get("set-cookie")).toContain("HttpOnly"); vi.unstubAllGlobals();
  });
  it.each(["admin", "seller"])("rejects a %s returned through customer login", async role => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ user: { ...user, role } }))));
    expect((await customerAuth(request("/api/auth/login", undefined, { email: user.email, password: "valid-password" }), "login")).status).toBe(403);
    vi.unstubAllGlobals();
  });
});
describe("administrator credential validation", () => {
  it("rejects an empty hash instead of accepting any password", async () => {
    process.env.ADMIN_PASSWORD_HASH = "salt:";
    expect((await adminLogin(request("/api/auth/admin/login", undefined, { email: "admin@example.com", password: "anything" }))).status).toBe(503);
  });
  it("accepts a configured scrypt password and rejects an incorrect password", async () => {
    const salt = "a".repeat(32);
    process.env.ADMIN_PASSWORD_HASH = salt + ":" + scryptSync("test-admin-password", salt, 64).toString("hex");
    expect((await adminLogin(request("/api/auth/admin/login", undefined, { email: "admin@example.com", password: "wrong" }))).status).toBe(401);
    const response = await adminLogin(request("/api/auth/admin/login", undefined, { email: "admin@example.com", password: "test-admin-password" }));
    expect(response.status).toBe(200); expect(await response.json()).not.toHaveProperty("token");
  });
});
describe("private customer data", () => {
  it("returns only the current customer's orders and prevents tracking someone else's order", async () => {
    writeFileSync(path.join(directory, "orders.json"), JSON.stringify([
      { id: "order-a", orderNumber: "A", customerId: user.id, totalAmount: 12, items: [], phone: "9800000000" },
      { id: "order-b", orderNumber: "B", customerId: "customer-b", totalAmount: 25, items: [], phone: "9800000001" },
    ]));
    const { token } = createSession(user);
    const response = await myOrders(request("/api/orders/my-orders", token));
    expect((await response.json()).data.map((o: { id: string }) => o.id)).toEqual(["order-a"]);
    expect((await track(request("/api/orders/track?orderNumber=B&phone=9800000001", token))).status).toBe(404);
    expect((await myOrders(request("/api/orders/my-orders"))).status).toBe(401);
  });
  it("rejects Google callbacks and returns HTTP 410 Gone since Google OAuth is disabled", async () => {
    const response = await googleCallback(request("/api/auth/google/callback?code=forged&state=forged"));
    expect(response.status).toBe(410);
    const body = await response.json();
    expect(body.error).toContain("Google sign-in is disabled");
    expect(response.cookies.get("gk_session")).toBeUndefined();
  });
});
