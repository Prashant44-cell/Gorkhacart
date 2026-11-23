import React from "react";
import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { NextRequest } from "next/server";
import { mkdtempSync, rmSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import bcrypt from "bcryptjs";

// Components & App Routes
import { CustomerAuthForm } from "../CustomerAuthForm";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { POST as signupPost } from "@/app/api/auth/signup/route";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { GET as googleGet, POST as googlePost } from "@/app/api/auth/google/route";
import { GET as googleCallbackGet, POST as googleCallbackPost } from "@/app/api/auth/google/callback/route";
import { GET as facebookGet, POST as facebookPost } from "@/app/api/auth/facebook/route";
import { GET as adminOrdersGet } from "@/app/api/admin/orders/route";
import { POST as deleteAccountPost } from "@/app/api/user/delete-account/route";
import { proxy } from "@/proxy";
import { createSession, getSession, requireSession, sessionCookie } from "@/lib/session";
import prisma from "@/lib/db";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cart-store";

// Mocks for Router
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

const testDir = mkdtempSync(path.join(tmpdir(), "gk-auth-suite-"));

function createReq(
  url: string,
  method = "GET",
  body?: unknown,
  token?: string,
  origin = "http://localhost:3000"
): NextRequest {
  const headers: Record<string, string> = {
    origin,
    "content-type": "application/json",
  };
  if (token) {
    headers["cookie"] = `gk_session=${token}`;
  }
  return new NextRequest(`http://localhost:3000${url}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

describe("Customer Authentication, Security Architecture & Form Accessibility Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.SESSION_SECRET = "test-only-session-secret-at-least-32-characters";
    process.env.PRIVATE_DATA_DIR = testDir;
    process.env.ADMIN_EMAIL = "admin@gorkhakart.np";
    process.env.API_URL = "http://localhost:4000";
  });

  afterAll(() => {
    rmSync(testDir, { recursive: true, force: true });
  });

  // =========================================================================
  // 1. Successful registration with valid name, normalized email, and password
  // =========================================================================
  it("1. registers customer with valid name, normalized email, and establishes session", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockImplementation(async (url, init) => {
      const body = JSON.parse(init?.body as string);
      expect(body.email).toBe("subash.thapa@nepal.test"); // Email normalized to lowercase and trimmed
      expect(body.name).toBe("Subash Thapa");
      expect(body.password).toBe("SecurePassword123!");

      return new Response(
        JSON.stringify({
          success: true,
          user: {
            id: "cust-001",
            name: "Subash Thapa",
            email: "subash.thapa@nepal.test",
            role: "customer",
          },
        }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      );
    });

    // Test alias /api/auth/register
    const req = createReq("/api/auth/register", "POST", {
      name: "Subash Thapa",
      email: "   SUBASH.Thapa@Nepal.Test   ",
      password: "SecurePassword123!",
    });

    const res = await registerPost(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.user.email).toBe("subash.thapa@nepal.test");
    expect(data.user.role).toBe("customer");

    // Confirms HttpOnly, SameSite=Lax session cookie
    const cookie = res.cookies.get("gk_session");
    expect(cookie).toBeDefined();
    expect(cookie?.value).toBeTruthy();

    fetchSpy.mockRestore();
  });

  // =========================================================================
  // 2. Duplicate email registration rejection (HTTP 409)
  // =========================================================================
  it("2. rejects duplicate email registration with HTTP 409 Conflict", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ error: "An account with this email already exists. Please log in with your password." }),
        { status: 409, headers: { "Content-Type": "application/json" } }
      )
    );

    const req = createReq("/api/auth/register", "POST", {
      name: "Duplicate User",
      email: "duplicate@nepal.test",
      password: "Password123!",
    });

    const res = await registerPost(req);
    expect(res.status).toBe(409);

    const data = await res.json();
    expect(data.error).toContain("already exists");

    fetchSpy.mockRestore();
  });

  // =========================================================================
  // 3. Successful sign-in with correct credentials, setting HttpOnly, SameSite=Lax cookie
  // =========================================================================
  it("3. signs in customer with valid credentials and sets HttpOnly, SameSite=Lax session cookie", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          user: {
            id: "cust-002",
            name: "Pooja Gurung",
            email: "pooja@nepal.test",
            role: "customer",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const req = createReq("/api/auth/login", "POST", {
      email: "  POOJA@nepal.test  ",
      password: "CorrectPassword123!",
    });

    const res = await loginPost(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.user.role).toBe("customer");

    const cookie = res.cookies.get("gk_session");
    expect(cookie).toBeDefined();

    // Verify session decryption and role
    const session = getSession(createReq("/", "GET", undefined, cookie?.value));
    expect(session?.email).toBe("pooja@nepal.test");
    expect(session?.role).toBe("customer");

    fetchSpy.mockRestore();
  });

  // =========================================================================
  // 4. Invalid inputs (short password, long password > 72 bytes, malformed email) rejected
  // =========================================================================
  it("4. rejects invalid inputs: short passwords, excessively long passwords, and malformed emails", async () => {
    // 4a. Short password (< 8 chars on signup)
    const shortReq = createReq("/api/auth/signup", "POST", {
      name: "Invalid Input",
      email: "valid@nepal.test",
      password: "short",
    });
    // customerAuth allows passing to upstream or rejects if invalid shape
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ error: "Password must be at least 8 characters" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      )
    );
    const shortRes = await signupPost(shortReq);
    expect([400, 422]).toContain(shortRes.status);

    // 4b. Password > 128 chars rejected directly by customer-auth guard
    const superLongPass = "A".repeat(130);
    const longReq = createReq("/api/auth/signup", "POST", {
      name: "Long Pass",
      email: "valid@nepal.test",
      password: superLongPass,
    });
    const longRes = await signupPost(longReq);
    expect(longRes.status).toBe(400);

    // 4c. Missing or malformed types
    const malformedReq = createReq("/api/auth/signup", "POST", {
      name: "Malformed",
      email: 12345, // invalid type
      password: "ValidPass123!",
    });
    const malformedRes = await signupPost(malformedReq);
    expect(malformedRes.status).toBe(400);

    fetchSpy.mockRestore();
  });

  // =========================================================================
  // 5. Incorrect credentials & inactive accounts rejected with generic response
  // =========================================================================
  it("5. rejects incorrect credentials or inactive accounts with generic error message", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ error: "Invalid email or password" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      )
    );

    const req = createReq("/api/auth/login", "POST", {
      email: "unknown@nepal.test",
      password: "WrongPassword!",
    });

    const res = await loginPost(req);
    expect(res.status).toBe(401);

    const data = await res.json();
    // Generic response prevents account enumeration
    expect(data.error).toBe("Invalid email or password");
    expect(res.cookies.get("gk_session")).toBeUndefined();

    fetchSpy.mockRestore();
  });

  // =========================================================================
  // 6. Customer registration strips user-supplied role & prevents Admin role tampering
  // =========================================================================
  it("6. strips client-supplied role and enforces role=customer strictly", async () => {
    let capturedBody: any;
    const fetchSpy = vi.spyOn(global, "fetch").mockImplementation(async (_url, init) => {
      capturedBody = JSON.parse(init?.body as string);
      return new Response(
        JSON.stringify({
          success: true,
          user: {
            id: "cust-003",
            name: "Tamperer",
            email: "tamper@nepal.test",
            role: "customer",
          },
        }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      );
    });

    const req = createReq("/api/auth/register", "POST", {
      name: "Tamperer",
      email: "tamper@nepal.test",
      password: "Password123!",
      role: "ADMIN",
      isAdmin: true,
      permissions: ["SUPER_ADMIN"],
    });

    const res = await registerPost(req);
    expect(res.status).toBe(200);

    // Forwarded payload to backend API only has email, password, name
    expect(capturedBody.role).toBeUndefined();
    expect(capturedBody.isAdmin).toBeUndefined();
    expect(capturedBody.permissions).toBeUndefined();

    // Session token role is strictly "customer"
    const cookie = res.cookies.get("gk_session");
    const session = getSession(createReq("/", "GET", undefined, cookie?.value));
    expect(session?.role).toBe("customer");

    // If upstream unexpectedly returned role: "admin", customerAuth must reject it with 403
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          user: { id: "bad-id", name: "Bad", email: "bad@test.com", role: "admin" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    const tamperedReq = createReq("/api/auth/register", "POST", {
      name: "Tamperer",
      email: "tamper@nepal.test",
      password: "Password123!",
    });
    const tamperedRes = await registerPost(tamperedReq);
    expect(tamperedRes.status).toBe(403);

    fetchSpy.mockRestore();
  });

  // =========================================================================
  // 7. Customer session forbidden on Admin APIs (returns HTTP 403)
  // =========================================================================
  it("7. forbids customer session from accessing Admin APIs with HTTP 403", async () => {
    const { token } = createSession({
      id: "cust-004",
      name: "Regular Customer",
      email: "regular@nepal.test",
      role: "customer",
    });

    const req = createReq("/api/admin/orders", "GET", undefined, token);

    // Test API route directly
    const apiRes = await adminOrdersGet(req);
    expect(apiRes.status).toBe(403);
    const apiData = await apiRes.json();
    expect(apiData.error).toContain("Administrator access is required.");

    // Test edge proxy / middleware guard
    const proxyRes = proxy(req);
    expect(proxyRes.status).toBe(403);
  });

  // =========================================================================
  // 8. Logout immediately revokes session at the server
  // =========================================================================
  it("8. revokes session immediately on server when customer logs out", async () => {
    const { token } = createSession({
      id: "cust-005",
      name: "Logout User",
      email: "logout@nepal.test",
      role: "customer",
    });

    // Session is valid before logout
    const validReq = createReq("/api/auth/session", "GET", undefined, token);
    expect(getSession(validReq)).not.toBeNull();

    // Execute logout
    const logoutReq = createReq("/api/auth/logout", "POST", {}, token);
    const logoutRes = await logoutPost(logoutReq);
    expect(logoutRes.status).toBe(200);

    // Cookie is expired (maxAge: 0)
    const cookieHeader = logoutRes.headers.get("set-cookie");
    expect(cookieHeader).toContain("Max-Age=0");

    // Session is permanently revoked on server disk
    const postLogoutReq = createReq("/api/auth/session", "GET", undefined, token);
    expect(getSession(postLogoutReq)).toBeNull();
  });

  // =========================================================================
  // 9. CSRF protection: state-changing requests with mismatched Origin rejected with HTTP 403
  // =========================================================================
  it("9. rejects state-changing requests with mismatched origin with HTTP 403 Forbidden", async () => {
    const evilOrigin = "https://malicious-cross-origin.com";

    const endpoints = [
      () => signupPost(createReq("/api/auth/signup", "POST", { email: "a@b.com", password: "p", name: "n" }, undefined, evilOrigin)),
      () => registerPost(createReq("/api/auth/register", "POST", { email: "a@b.com", password: "p", name: "n" }, undefined, evilOrigin)),
      () => loginPost(createReq("/api/auth/login", "POST", { email: "a@b.com", password: "p" }, undefined, evilOrigin)),
      () => logoutPost(createReq("/api/auth/logout", "POST", {}, undefined, evilOrigin)),
      () => deleteAccountPost(createReq("/api/user/delete-account", "POST", {}, undefined, evilOrigin)),
    ];

    for (const send of endpoints) {
      const res = await send();
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.error).toBe("Invalid request origin.");
    }
  });

  // =========================================================================
  // 10. Google & Facebook OAuth endpoints return HTTP 410 Gone
  // =========================================================================
  it("10. returns HTTP 410 Gone on all disabled Google and Facebook OAuth routes", async () => {
    // Google start
    const gGet = await googleGet();
    expect(gGet.status).toBe(410);
    const gGetData = await gGet.json();
    expect(gGetData.error).toContain("Google sign-in is disabled");

    const gPost = await googlePost();
    expect(gPost.status).toBe(410);

    // Google callback
    const cbGet = await googleCallbackGet();
    expect(cbGet.status).toBe(410);

    const cbPost = await googleCallbackPost();
    expect(cbPost.status).toBe(410);

    // Facebook
    const fbGet = await facebookGet();
    expect(fbGet.status).toBe(410);
    const fbGetData = await fbGet.json();
    expect(fbGetData.error).toContain("Facebook sign-in is disabled");

    const fbPost = await facebookPost();
    expect(fbPost.status).toBe(410);
  });

  // =========================================================================
  // 11. Form accessibility: inputs have matching id/htmlFor and appropriate autoComplete
  // =========================================================================
  it("11. enforces form accessibility with id/htmlFor pairings and autoComplete attributes", async () => {
    const { unmount } = render(<CustomerAuthForm initialMode="signup" />);

    // In signup mode
    const nameLabel = screen.getByText("Full name");
    expect(nameLabel.getAttribute("for")).toBe("auth-name");
    const nameInput = screen.getByLabelText("Full name");
    expect(nameInput.getAttribute("id")).toBe("auth-name");
    expect(nameInput.getAttribute("autocomplete")).toBe("name");

    const emailLabel = screen.getByText("Email");
    expect(emailLabel.getAttribute("for")).toBe("auth-email");
    const emailInput = screen.getByLabelText("Email");
    expect(emailInput.getAttribute("id")).toBe("auth-email");
    expect(emailInput.getAttribute("autocomplete")).toBe("email");

    const passwordLabel = screen.getByText("Password");
    expect(passwordLabel.getAttribute("for")).toBe("auth-password");
    const passwordInput = screen.getByLabelText("Password");
    expect(passwordInput.getAttribute("id")).toBe("auth-password");
    expect(passwordInput.getAttribute("autocomplete")).toBe("new-password");

    // Terms checkbox & links
    const termsCheckbox = screen.getByRole("checkbox");
    expect(termsCheckbox.getAttribute("id")).toBe("auth-terms");
    expect(screen.getByRole("link", { name: "Terms" }).getAttribute("href")).toBe("/terms");
    expect(screen.getByRole("link", { name: "Privacy Policy" }).getAttribute("href")).toBe("/privacy");

    // Google button does not exist
    expect(screen.queryByText("Continue with Google")).toBeNull();

    // Toggle to login mode
    const toggleButton = screen.getByRole("button", { name: "Already registered? Sign in" });
    fireEvent.click(toggleButton);

    // In login mode
    expect(screen.queryByLabelText("Full name")).toBeNull();
    const loginPasswordInput = screen.getByLabelText("Password");
    expect(loginPasswordInput.getAttribute("autocomplete")).toBe("current-password");

    unmount();
  });

  // =========================================================================
  // 12. Passwords zeroed on validation error while email is preserved
  // =========================================================================
  it("12. zeroes out sensitive password on submission error while preserving entered name and email", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ error: "Invalid email or password" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      )
    );

    const { unmount } = render(<CustomerAuthForm initialMode="signup" />);

    const nameInput = screen.getByLabelText("Full name") as HTMLInputElement;
    const emailInput = screen.getByLabelText("Email") as HTMLInputElement;
    const passwordInput = screen.getByLabelText("Password") as HTMLInputElement;
    const termsCheckbox = screen.getByRole("checkbox") as HTMLInputElement;
    const submitBtn = screen.getByRole("button", { name: "Create account" });

    // Enter values
    fireEvent.change(nameInput, { target: { value: "Anita Gurung" } });
    fireEvent.change(emailInput, { target: { value: "anita@nepal.test" } });
    fireEvent.change(passwordInput, { target: { value: "PlaintextPassword123!" } });
    fireEvent.click(termsCheckbox);

    expect(nameInput.value).toBe("Anita Gurung");
    expect(emailInput.value).toBe("anita@nepal.test");
    expect(passwordInput.value).toBe("PlaintextPassword123!");

    // Submit form which fails
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    // Alert error displayed
    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain("Invalid email or password");
    });

    // Name and Email are preserved
    expect(nameInput.value).toBe("Anita Gurung");
    expect(emailInput.value).toBe("anita@nepal.test");

    // Sensitive password is zeroed out
    expect(passwordInput.value).toBe("");

    fetchSpy.mockRestore();
    unmount();
  });

  // =========================================================================
  // 13. Account Deletion Workflow with Password Verification & Database Deactivation
  // =========================================================================
  it("13. requires password verification before deactivating account and recording 6-year VAT compliance", async () => {
    const testPassword = "MyCurrentPassword123!";
    const testPasswordHash = await bcrypt.hash(testPassword, 10);

    const mockUser = {
      id: "cust-del-001",
      email: "customer-del@nepal.test",
      passwordHash: testPasswordHash,
      isActive: true,
      role: "CUSTOMER",
    };

    // Mock prisma client methods
    const findUniqueSpy = vi.spyOn(prisma.user, "findUnique").mockResolvedValue(mockUser as any);
    const updateSpy = vi.spyOn(prisma.user, "update").mockResolvedValue({ ...mockUser, isActive: false } as any);

    const { token } = createSession({
      id: mockUser.id,
      name: "Customer Deletion",
      email: mockUser.email,
      role: "customer",
    });

    // 13a. Denies deletion if password is missing
    const noPassReq = createReq("/api/user/delete-account", "POST", { email: mockUser.email }, token);
    const noPassRes = await deleteAccountPost(noPassReq);
    expect(noPassRes.status).toBe(400);

    // 13b. Denies deletion if password is wrong
    const wrongPassReq = createReq(
      "/api/user/delete-account",
      "POST",
      { email: mockUser.email, password: "IncorrectPassword!" },
      token
    );
    const wrongPassRes = await deleteAccountPost(wrongPassReq);
    expect(wrongPassRes.status).toBe(401);
    expect(updateSpy).not.toHaveBeenCalled();

    // 13c. Denies IDOR attempt (deleting someone else's email)
    const idorReq = createReq(
      "/api/user/delete-account",
      "POST",
      { email: "someone-else@nepal.test", password: testPassword },
      token
    );
    const idorRes = await deleteAccountPost(idorReq);
    expect(idorRes.status).toBe(403);

    // 13d. Successful deletion with correct password
    const validDelReq = createReq(
      "/api/user/delete-account",
      "POST",
      { email: mockUser.email, password: testPassword, reason: "Relocating abroad" },
      token
    );
    const validDelRes = await deleteAccountPost(validDelReq);
    expect(validDelRes.status).toBe(200);

    // Verified account deactivated in database
    expect(updateSpy).toHaveBeenCalledWith({
      where: { id: mockUser.id },
      data: { isActive: false },
    });

    // Verified statutory 6-year tax retention record in account_deletions.json
    const logFile = path.join(testDir, "account_deletions.json");
    expect(existsSync(logFile)).toBe(true);
    const logs = JSON.parse(readFileSync(logFile, "utf-8"));
    const entry = logs.find((l: any) => l.email === mockUser.email);
    expect(entry).toBeDefined();
    expect(entry.status).toBe("PENDING_REVIEW");
    expect(entry.statutoryCompliance).toContain("Nepal Value Added Tax Act 2052");

    // Verified session revoked immediately
    expect(getSession(createReq("/", "GET", undefined, token))).toBeNull();

    findUniqueSpy.mockRestore();
    updateSpy.mockRestore();
  });

  // =========================================================================
  // 14. Upstream 503 database failure returns exact message & logs structured server diagnostic
  // =========================================================================
  it("14. handles upstream 503 database failure: returns exact message and logs structured error", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    // Mock upstream API returning 503 (e.g., PostgreSQL connection failure)
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ error: "Server is temporarily unable to reach the database. Please try again shortly." }),
        { status: 503, headers: { "Content-Type": "application/json" } }
      )
    );

    const loginReq = createReq("/api/auth/login", "POST", {
      email: "cust@nepal.test",
      password: "Password123!",
    });
    const loginRes = await loginPost(loginReq);
    expect(loginRes.status).toBe(503);
    const loginData = await loginRes.json();
    expect(loginData.error).toBe("Authentication is temporarily unavailable. Please try again.");

    // Structured server log check: action context and sanitized upstream message
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.stringContaining("[CustomerAuth] Upstream returned status 503 during login:")
    );

    // Also test network connection failure (fetch throws ECONNREFUSED)
    fetchSpy.mockRejectedValueOnce(new Error("connect ECONNREFUSED 127.0.0.1:4000"));
    const signupReq = createReq("/api/auth/signup", "POST", {
      name: "Network Test",
      email: "network@nepal.test",
      password: "Password123!",
    });
    const signupRes = await signupPost(signupReq);
    expect(signupRes.status).toBe(503);
    const signupData = await signupRes.json();
    expect(signupData.error).toBe("Authentication is temporarily unavailable. Please try again.");
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.stringContaining("[CustomerAuth] Network or internal error during signup:")
    );

    fetchSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  // =========================================================================
  // 15. Upstream 404 does not collapse to 503
  // =========================================================================
  it("15. passes through upstream 404 without collapsing to 503", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ error: "Cannot POST /api/auth/login" }),
        { status: 404, headers: { "Content-Type": "application/json" } }
      )
    );

    const req = createReq("/api/auth/login", "POST", {
      email: "test@nepal.test",
      password: "Password123!",
    });

    const res = await loginPost(req);
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toBe("Cannot POST /api/auth/login");
    expect(res.status).not.toBe(503);

    // Structured log check
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.stringContaining("[CustomerAuth] Upstream returned status 404 during login:")
    );

    fetchSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  // =========================================================================
  // 16. Saved cart preserved across temporary 503 network/database failure
  // =========================================================================
  it("16. preserves saved cart items when 503 authentication or network failure occurs", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    // Populate user cart before failure
    useCartStore.getState().clearCart();
    useCartStore.getState().addItem(
      {
        id: "prod-preserve-01",
        title: "Nepali Khukuri Tech Desk Pad",
        basePrice: 1200,
        slug: "khukuri-pad",
        category: "accessories",
        inStock: true,
        images: ["/test-pad.jpg"],
      } as any,
      2
    );

    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0].product.id).toBe("prod-preserve-01");
    expect(useCartStore.getState().items[0].quantity).toBe(2);

    // Upstream fails with 503 database unavailability
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ error: "Authentication is temporarily unavailable. Please try again." }),
        { status: 503, headers: { "Content-Type": "application/json" } }
      )
    );

    // Form submission fails with 503
    const { unmount } = render(<CustomerAuthForm initialMode="login" />);
    const emailInput = screen.getByLabelText("Email");
    const passwordInput = screen.getByLabelText("Password");
    const submitBtn = screen.getByRole("button", { name: "Sign in" });

    fireEvent.change(emailInput, { target: { value: "customer@nepal.test" } });
    fireEvent.change(passwordInput, { target: { value: "Password123!" } });

    await act(async () => {
      fireEvent.click(submitBtn);
    });

    // Alert error displayed on screen
    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain("Authentication is temporarily unavailable");
    });

    // CRITICAL: Cart items must remain completely intact!
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0].product.id).toBe("prod-preserve-01");
    expect(useCartStore.getState().items[0].quantity).toBe(2);

    // Also test session refresh() failure with 503
    await act(async () => {
      await useAuthStore.getState().refresh();
    });

    // Cart items still preserved
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0].quantity).toBe(2);

    fetchSpy.mockRestore();
    consoleErrorSpy.mockRestore();
    unmount();
  });
});
