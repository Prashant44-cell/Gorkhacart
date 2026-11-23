import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { createSession, seal } from "@/lib/session";
import { getEdgeSession, getEdgeSessionRole, unsealEdge, unsealEdgeWebCrypto } from "@/lib/edge-session";
import { proxy } from "@/proxy";
import fs from "node:fs";
import path from "node:path";

describe("Edge Session Decoupling & Proxy Security Suite", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.SESSION_SECRET = "12345678901234567890123456789012";
    process.env.ADMIN_EMAIL = "admin@gorkhakart.test";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  function makeRequest(pathname: string, method = "GET", cookieToken?: string): NextRequest {
    const url = `http://localhost:3000${pathname}`;
    const headers = new Headers();
    if (cookieToken) {
      headers.set("cookie", `gk_session=${cookieToken}`);
    }
    return new NextRequest(url, { method, headers });
  }

  // 1. Static edge-safety verification
  it("strictly enforces that proxy.ts and edge-session.ts do not import node:fs or @/lib/session", () => {
    const proxySource = fs.readFileSync(path.resolve(__dirname, "../../proxy.ts"), "utf-8");
    const edgeSessionSource = fs.readFileSync(path.resolve(__dirname, "../edge-session.ts"), "utf-8");

    // Must not import node:fs, node:path, or node:child_process
    expect(proxySource).not.toMatch(/node:fs/);
    expect(proxySource).not.toMatch(/["']fs["']/);
    expect(proxySource).not.toMatch(/node:path/);
    expect(proxySource).not.toMatch(/@\/lib\/session/);

    expect(edgeSessionSource).not.toMatch(/node:fs/);
    expect(edgeSessionSource).not.toMatch(/["']fs["']/);
    expect(edgeSessionSource).not.toMatch(/node:path/);
    expect(edgeSessionSource).not.toMatch(/node:child_process/);
  });

  // 2. Cryptographic unsealing with in-memory sync unsealer
  it("unseals a genuine AES-256-GCM token created by session.seal synchronously", () => {
    const { token, session } = createSession({
      id: "admin-42",
      name: "Gorkha Operations Admin",
      email: "admin@gorkhakart.test",
      role: "admin",
    });

    const edgeSession = unsealEdge(token);
    expect(edgeSession).not.toBeNull();
    expect(edgeSession?.id).toBe("admin-42");
    expect(edgeSession?.email).toBe("admin@gorkhakart.test");
    expect(edgeSession?.role).toBe("admin");
    expect(edgeSession?.expiresAt).toBe(session.expiresAt);
  });

  // 3. Cryptographic unsealing with Web Crypto API
  it("unseals a genuine AES-256-GCM token with Web Crypto async unsealer", async () => {
    const { token, session } = createSession({
      id: "admin-43",
      name: "Edge Web Crypto Admin",
      email: "admin@gorkhakart.test",
      role: "admin",
    });

    const edgeSession = await unsealEdgeWebCrypto(token);
    expect(edgeSession).not.toBeNull();
    expect(edgeSession?.id).toBe("admin-43");
    expect(edgeSession?.email).toBe("admin@gorkhakart.test");
    expect(edgeSession?.role).toBe("admin");
    expect(edgeSession?.expiresAt).toBe(session.expiresAt);
  });

  // 4. Rejects tampered tokens (AES-GCM integrity check)
  it("rejects tampered tokens with invalid ciphertext or auth tag", () => {
    const { token } = createSession({
      id: "admin-42",
      name: "Admin",
      email: "admin@gorkhakart.test",
      role: "admin",
    });

    const parts = token.split(".");
    // Tamper with ciphertext
    const tamperedCiphertext = parts[2].slice(0, -4) + "AAAA";
    const tamperedToken = `${parts[0]}.${parts[1]}.${tamperedCiphertext}`;

    const result = unsealEdge(tamperedToken);
    expect(result).toBeNull();

    // Tamper with auth tag
    const tamperedTag = "BBBB" + parts[1].slice(4);
    const tamperedTagToken = `${parts[0]}.${tamperedTag}.${parts[2]}`;
    const result2 = unsealEdge(tamperedTagToken);
    expect(result2).toBeNull();
  });

  // 5. Rejects expired sessions
  it("rejects expired sessions cleanly", () => {
    const pastTimestamp = Math.floor(Date.now() / 1000) - 300;
    const expiredToken = seal({
      id: "exp-01",
      name: "Old Session",
      email: "admin@gorkhakart.test",
      role: "admin",
      expiresAt: pastTimestamp,
    });

    const result = unsealEdge(expiredToken);
    expect(result).toBeNull();
  });

  // 6. Admin role verification against ADMIN_EMAIL
  it("rejects session claiming admin role if email does not match configured ADMIN_EMAIL", () => {
    const { token } = createSession({
      id: "imposter-01",
      name: "Imposter Admin",
      email: "imposter@external.com",
      role: "admin",
    });

    const result = unsealEdge(token);
    expect(result).toBeNull();
  });

  // 7. getEdgeSession and getEdgeSessionRole from NextRequest
  it("extracts session role accurately from cookies on NextRequest", () => {
    const { token: adminToken } = createSession({
      id: "adm-1",
      name: "Admin",
      email: "admin@gorkhakart.test",
      role: "admin",
    });

    const { token: customerToken } = createSession({
      id: "cust-1",
      name: "Customer",
      email: "cust@nepal.test",
      role: "customer",
    });

    const adminReq = makeRequest("/admin", "GET", adminToken);
    const customerReq = makeRequest("/", "GET", customerToken);
    const guestReq = makeRequest("/", "GET");

    expect(getEdgeSessionRole(adminReq)).toBe("admin");
    expect(getEdgeSessionRole(customerReq)).toBe("customer");
    expect(getEdgeSessionRole(guestReq)).toBeNull();

    const adminSession = getEdgeSession(adminReq);
    expect(adminSession?.id).toBe("adm-1");
  });

  // 8. Proxy allows admin to access /admin and /api/admin/*
  it("proxy allows authenticated administrator to access /admin and /api/admin/*", () => {
    const { token: adminToken } = createSession({
      id: "adm-1",
      name: "Admin",
      email: "admin@gorkhakart.test",
      role: "admin",
    });

    const pageReq = makeRequest("/admin", "GET", adminToken);
    const pageRes = proxy(pageReq);
    expect(pageRes.status).toBe(200);

    const apiReq = makeRequest("/api/admin/orders", "GET", adminToken);
    const apiRes = proxy(apiReq);
    expect(apiRes.status).toBe(200);
  });

  // 9. Proxy redirects unauthenticated or customer users from /admin to /admin-login
  it("proxy redirects non-admin requests to /admin-login with HTTP 307", () => {
    const guestReq = makeRequest("/admin", "GET");
    const guestRes = proxy(guestReq);
    expect(guestRes.status).toBe(307);
    expect(guestRes.headers.get("location")).toContain("/admin-login");

    const { token: customerToken } = createSession({
      id: "cust-1",
      name: "Customer",
      email: "cust@nepal.test",
      role: "customer",
    });
    const customerReq = makeRequest("/admin/products", "GET", customerToken);
    const customerRes = proxy(customerReq);
    expect(customerRes.status).toBe(307);
    expect(customerRes.headers.get("location")).toContain("/admin-login");
  });

  // 10. Proxy returns 403 on /api/admin/* for customer or guest
  it("proxy returns HTTP 403 for non-admin requests to /api/admin/*", async () => {
    const guestReq = makeRequest("/api/admin/orders", "GET");
    const guestRes = proxy(guestReq);
    expect(guestRes.status).toBe(403);
    const data = await guestRes.json();
    expect(data.error).toBe("Administrator authorization required.");

    const { token: customerToken } = createSession({
      id: "cust-1",
      name: "Customer",
      email: "cust@nepal.test",
      role: "customer",
    });
    const customerReq = makeRequest("/api/admin/inventory/adjust", "GET", customerToken);
    const customerRes = proxy(customerReq);
    expect(customerRes.status).toBe(403);
  });
});
