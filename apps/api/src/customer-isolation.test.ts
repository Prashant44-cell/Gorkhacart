import { beforeEach, afterAll, describe, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { scryptSync } from "node:crypto";
import { createRequire } from "node:module";

const requireWeb = createRequire(path.resolve("../web/package.json"));
const { NextRequest } = requireWeb("next/server");

import { createSession, getSession, revokeSession } from "../../web/src/lib/session";
import { proxy } from "../../web/src/proxy";
import { GET as myOrders } from "../../web/src/app/api/orders/my-orders/route";
import { GET as trackOrder } from "../../web/src/app/api/orders/track/route";
import { POST as adminLogin } from "../../web/src/app/api/auth/admin/login/route";

const directory = mkdtempSync(path.join(tmpdir(), "gk-isolation-"));

// Mock safe test identities
const customer1 = {
  id: "cust-uuid-0001",
  name: "Aayush Shrestha",
  email: "aayush@nepal.test",
  role: "customer" as const,
};

const customer2 = {
  id: "cust-uuid-0002",
  name: "Pooja Gurung",
  email: "pooja@nepal.test",
  role: "customer" as const,
};

const adminAccount = {
  id: "admin-uuid-0099",
  name: "Gorkhacart Admin",
  email: "admin@gorkhakart.np",
  role: "admin" as const,
};

function buildRequest(url: string, token?: string, body?: unknown, origin = "http://localhost:3000") {
  return new NextRequest("http://localhost:3000" + url, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      ...(token ? { cookie: "gk_session=" + token } : {}),
      origin,
      "content-type": "application/json",
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

beforeEach(() => {
  vi.restoreAllMocks();
  process.env.SESSION_SECRET = "test-only-session-secret-at-least-32-characters";
  process.env.PRIVATE_DATA_DIR = directory;
  process.env.ADMIN_EMAIL = "admin@gorkhakart.np";

  // Pre-seed orders for Customer 1 and Customer 2 in private order store
  writeFileSync(
    path.join(directory, "orders.json"),
    JSON.stringify([
      {
        id: "order-c1-001",
        orderNumber: "GK-10001",
        customerId: customer1.id,
        customerName: customer1.name,
        phone: "9841000001",
        province: "Bagmati",
        city: "Kathmandu",
        address: "New Baneshwor, Ward 10",
        totalAmount: 1850,
        status: "confirmed",
        items: [{ id: "item-1", name: "Nepali Dhaka Topi", quantity: 1, price: 1850 }],
        createdAt: "2026-11-01T10:00:00.000Z",
      },
      {
        id: "order-c2-002",
        orderNumber: "GK-20002",
        customerId: customer2.id,
        customerName: customer2.name,
        phone: "9841000002",
        province: "Gandaki",
        city: "Pokhara",
        address: "Lakeside, Ward 6",
        totalAmount: 4500,
        status: "confirmed",
        items: [{ id: "item-2", name: "Brass Singing Bowl", quantity: 1, price: 4500 }],
        createdAt: "2026-11-02T12:30:00.000Z",
      },
    ])
  );
});

afterAll(() => {
  rmSync(directory, { recursive: true, force: true });
});

describe("Two separate customer accounts and admin account isolation", () => {
  it("strictly isolates private orders between Customer 1 and Customer 2", async () => {
    const session1 = createSession(customer1).token;
    const session2 = createSession(customer2).token;

    // Customer 1 requests their orders
    const res1 = await myOrders(buildRequest("/api/orders/my-orders", session1));
    expect(res1.status).toBe(200);
    const body1 = await res1.json();
    expect(body1.success).toBe(true);
    expect(body1.data).toHaveLength(1);
    expect(body1.data[0].id).toBe("order-c1-001");
    expect(body1.data[0].customerId).toBe(customer1.id);
    expect(body1.data[0].customerName).toBe(customer1.name);

    // Customer 2 requests their orders
    const res2 = await myOrders(buildRequest("/api/orders/my-orders", session2));
    expect(res2.status).toBe(200);
    const body2 = await res2.json();
    expect(body2.success).toBe(true);
    expect(body2.data).toHaveLength(1);
    expect(body2.data[0].id).toBe("order-c2-002");
    expect(body2.data[0].customerId).toBe(customer2.id);
    expect(body2.data[0].customerName).toBe(customer2.name);
  });

  it("prevents Customer 1 from accessing Customer 2's order via tracking", async () => {
    const session1 = createSession(customer1).token;

    // Customer 1 attempts to track Customer 2's order using Customer 2's phone
    const resCross = await trackOrder(
      buildRequest("/api/orders/track?orderNumber=GK-20002&phone=9841000002", session1)
    );
    expect(resCross.status).toBe(404);

    // Customer 1 attempts to track Customer 2's order with Customer 1's own phone
    const resMismatch = await trackOrder(
      buildRequest("/api/orders/track?orderNumber=GK-20002&phone=9841000001", session1)
    );
    expect(resMismatch.status).toBe(404);

    // Customer 1 tracks their own legitimate order
    const resLegit = await trackOrder(
      buildRequest("/api/orders/track?orderNumber=GK-10001&phone=9841000001", session1)
    );
    expect(resLegit.status).toBe(200);
    const legitData = await resLegit.json();
    expect(legitData.data.orderNumber).toBe("GK-10001");
  });

  it("clears customer state and revokes session on logout, denying replay", async () => {
    const { token } = createSession(customer1);
    const req = buildRequest("/api/orders/my-orders", token);

    // Verify authenticated first
    expect(getSession(req)?.id).toBe(customer1.id);

    // Perform session revocation (logout)
    revokeSession(req);

    // Replay of the same cookie must be denied
    expect(getSession(req)).toBeNull();

    // Endpoints must reject the revoked cookie with 401
    const resAfterLogout = await myOrders(req);
    expect(resAfterLogout.status).toBe(401);
  });

  it("enforces admin access restrictions against Customer 1 and Customer 2", () => {
    const session1 = createSession(customer1).token;
    const session2 = createSession(customer2).token;

    // Customer 1 blocked from admin pages and APIs
    expect(proxy(buildRequest("/admin", session1)).status).toBe(307);
    expect(proxy(buildRequest("/admin/products", session1)).status).toBe(307);
    expect(proxy(buildRequest("/api/admin/orders", session1)).status).toBe(403);
    expect(proxy(buildRequest("/api/admin/database", session1)).status).toBe(403);

    // Customer 2 also blocked
    expect(proxy(buildRequest("/admin", session2)).status).toBe(307);
    expect(proxy(buildRequest("/admin/products", session2)).status).toBe(307);
    expect(proxy(buildRequest("/api/admin/orders", session2)).status).toBe(403);

    // Unauthenticated blocked
    expect(proxy(buildRequest("/admin")).status).toBe(307);
    expect(proxy(buildRequest("/api/admin/orders")).status).toBe(403);
  });

  it("allows verified administrator access with salted scrypt hash verification", async () => {
    const salt = "b".repeat(32);
    const password = "StrongAdminPassword2026!";
    process.env.ADMIN_PASSWORD_HASH = salt + ":" + scryptSync(password, salt, 64).toString("hex");

    // Invalid admin credentials rejected
    const badLogin = await adminLogin(
      buildRequest("/api/auth/admin/login", undefined, {
        email: "admin@gorkhakart.np",
        password: "wrong-password",
      })
    );
    expect(badLogin.status).toBe(401);

    // Legitimate admin login accepted
    const goodLogin = await adminLogin(
      buildRequest("/api/auth/admin/login", undefined, {
        email: "admin@gorkhakart.np",
        password,
      })
    );
    expect(goodLogin.status).toBe(200);

    // Admin session allows access through proxy
    const adminSession = createSession(adminAccount).token;
    expect(proxy(buildRequest("/admin", adminSession)).headers.get("x-middleware-next")).toBe("1");
    expect(proxy(buildRequest("/admin/products", adminSession)).headers.get("x-middleware-next")).toBe("1");
    expect(proxy(buildRequest("/api/admin/orders", adminSession)).headers.get("x-middleware-next")).toBe("1");
  });

  it("verifies deprecated seller routes return 404 for all visitors and customers", () => {
    const session1 = createSession(customer1).token;

    // Seller routes must return 404
    expect(proxy(buildRequest("/seller")).status).toBe(404);
    expect(proxy(buildRequest("/seller/add-item")).status).toBe(404);
    expect(proxy(buildRequest("/api/sellers")).status).toBe(404);
    expect(proxy(buildRequest("/api/sellers/applications")).status).toBe(404);
    expect(proxy(buildRequest("/api/admin/sellers")).status).toBe(404);

    // Authenticated customer also gets 404 on seller routes
    expect(proxy(buildRequest("/seller", session1)).status).toBe(404);
    expect(proxy(buildRequest("/api/sellers", session1)).status).toBe(404);
  });
});

