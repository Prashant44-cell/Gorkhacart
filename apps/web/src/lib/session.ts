import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { NextRequest } from "next/server";
import { resolveDataDir } from "./data-dir";

export const CUSTOMER_SESSION_COOKIE = "gk_customer_session";
export const ADMIN_SESSION_COOKIE = "gk_admin_session";
export const LEGACY_SESSION_COOKIE = "gk_session";

const SESSION_COOKIE = LEGACY_SESSION_COOKIE;
const SESSION_TTL_SECONDS = 8 * 60 * 60;

export type SessionRole = "customer" | "admin";

export interface CustomerSession {
  id: string;
  name: string;
  email: string;
  role: "customer";
  sellerId?: string;
  expiresAt: number;
}

export interface AdminSession {
  id: string;
  name: string;
  email: string;
  role: "admin";
  sellerId?: string;
  pwdHash: string;
  expiresAt: number;
}

export type AppSession = CustomerSession | AdminSession;

export function getAdminPasswordFingerprint(): string {
  const hash = process.env.ADMIN_PASSWORD_HASH || "";
  return createHash("sha256").update(hash).digest("hex").slice(0, 16);
}

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("A session secret of at least 32 characters is required.");
  return createHash("sha256").update(secret).digest();
}

export function seal(value: unknown): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(b => b.toString("base64url")).join(".");
}

export function unseal(token: string): unknown {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Invalid token");
  const [iv, tag, encrypted] = parts.map(p => Buffer.from(p, "base64url"));
  if (iv.length !== 12 || tag.length !== 16) throw new Error("Invalid token");
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return JSON.parse(Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8"));
}

function revokedPath(token: string) {
  return path.join(
    resolveDataDir(),
    "revoked-sessions",
    createHash("sha256").update(token).digest("hex")
  );
}

function markRevoked(token: string) {
  const file = revokedPath(token);
  mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  writeFileSync(file, "", { mode: 0o600 });
}

export function revokeCustomerSession(request: NextRequest) {
  const customerToken = request.cookies.get(CUSTOMER_SESSION_COOKIE)?.value;
  if (customerToken) markRevoked(customerToken);
  const legacyToken = request.cookies.get(LEGACY_SESSION_COOKIE)?.value;
  if (legacyToken) {
    try {
      const s = unseal(legacyToken) as AppSession;
      if (s?.role === "customer") markRevoked(legacyToken);
    } catch {
      markRevoked(legacyToken);
    }
  }
}

export function revokeAdminSession(request: NextRequest) {
  const adminToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (adminToken) markRevoked(adminToken);
  const legacyToken = request.cookies.get(LEGACY_SESSION_COOKIE)?.value;
  if (legacyToken) {
    try {
      const s = unseal(legacyToken) as AppSession;
      if (s?.role === "admin") markRevoked(legacyToken);
    } catch {
      markRevoked(legacyToken);
    }
  }
}

export function revokeSession(request: NextRequest) {
  revokeCustomerSession(request);
  revokeAdminSession(request);
}

export function createSession(
  user: Omit<CustomerSession, "expiresAt"> | (Omit<AdminSession, "expiresAt"> & { pwdHash?: string }) | (Omit<AppSession, "expiresAt"> & { pwdHash?: string })
): { token: string; session: AppSession } {
  const expiresAt = Math.floor(Date.now() / 1000) + (user.role === "admin" ? 3600 : SESSION_TTL_SECONDS);
  if (user.role === "admin") {
    const adminSession: AdminSession = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: "admin",
      sellerId: (user as any).sellerId,
      pwdHash: (user as any).pwdHash || getAdminPasswordFingerprint(),
      expiresAt,
    };
    return { token: seal(adminSession), session: adminSession };
  }
  const customerSession: CustomerSession = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: "customer",
    sellerId: (user as any).sellerId,
    expiresAt,
  };
  return { token: seal(customerSession), session: customerSession };
}

export function getCustomerSession(request: NextRequest): CustomerSession | null {
  const token =
    request.cookies.get(CUSTOMER_SESSION_COOKIE)?.value ||
    request.cookies.get(LEGACY_SESSION_COOKIE)?.value;
  if (!token || token.length > 8192) return null;
  try {
    if (existsSync(/* turbopackIgnore: true */ revokedPath(token))) return null;
    const session = unseal(token) as AppSession;
    if (
      !session ||
      typeof session.id !== "string" ||
      typeof session.email !== "string" ||
      typeof session.name !== "string" ||
      session.role !== "customer" ||
      !Number.isFinite(session.expiresAt) ||
      session.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return session as CustomerSession;
  } catch {
    return null;
  }
}

export function getAdminSession(request: NextRequest): AdminSession | null {
  const token =
    request.cookies.get(ADMIN_SESSION_COOKIE)?.value ||
    request.cookies.get(LEGACY_SESSION_COOKIE)?.value;
  if (!token || token.length > 8192) return null;
  try {
    if (existsSync(/* turbopackIgnore: true */ revokedPath(token))) return null;
    const session = unseal(token) as AppSession;
    if (
      !session ||
      typeof session.id !== "string" ||
      typeof session.email !== "string" ||
      typeof session.name !== "string" ||
      session.role !== "admin" ||
      !Number.isFinite(session.expiresAt) ||
      session.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    if (
      process.env.ADMIN_EMAIL &&
      session.email.trim().toLowerCase() !== process.env.ADMIN_EMAIL.trim().toLowerCase()
    ) {
      return null;
    }
    if (
      process.env.ADMIN_PASSWORD_HASH &&
      (session as AdminSession).pwdHash !== getAdminPasswordFingerprint()
    ) {
      return null;
    }
    return session as AdminSession;
  } catch {
    return null;
  }
}

export function getSession(request: NextRequest): AppSession | null {
  const pathname = request.nextUrl?.pathname || "";
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    return getAdminSession(request);
  }
  // Storefront and customer APIs must never fall back to an administrator cookie.
  return getCustomerSession(request);
}

export function isAllowedSameOrigin(request: NextRequest): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    return true;
  }
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  if (origin) {
    if (origin === request.nextUrl.origin) return true;
    if (host && (origin === `http://${host}` || origin === `https://${host}`)) return true;
    return false;
  }

  // If Origin header is omitted (common for same-origin fetch/DELETE without body in browsers):
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite === "same-origin" || secFetchSite === "none") {
    return true;
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refUrl = new URL(referer);
      if (refUrl.origin === request.nextUrl.origin) return true;
      if (host && refUrl.host === host) return true;
    } catch {
      return false;
    }
  }

  if (host && (host === request.nextUrl.host || host === request.headers.get(":authority"))) {
    return true;
  }

  return false;
}

export function requireCustomerSession(request: NextRequest): CustomerSession | null {
  if (!isAllowedSameOrigin(request)) {
    return null;
  }
  return getCustomerSession(request);
}

export function requireAdminSession(request: NextRequest): AdminSession | null {
  if (!isAllowedSameOrigin(request)) {
    return null;
  }
  return getAdminSession(request);
}

export function requireSession(request: NextRequest, roles: SessionRole[]): AppSession | null {
  if (!isAllowedSameOrigin(request)) {
    return null;
  }
  if (roles.length === 1 && roles[0] === "admin") {
    return getAdminSession(request);
  }
  if (roles.length === 1 && roles[0] === "customer") {
    return getCustomerSession(request);
  }
  const session = getSession(request);
  return session && roles.includes(session.role) ? session : null;
}

export function customerSessionCookie(token: string) {
  return {
    name: CUSTOMER_SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: SESSION_TTL_SECONDS,
    path: "/",
  };
}

export function adminSessionCookie(token: string) {
  return {
    name: ADMIN_SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    // Session cookie: the browser removes it when the browser session ends.
    // The encrypted token still has a one-hour server-side expiry as a fallback.
    path: "/",
  };
}

export function clearCustomerSessionCookie() {
  return {
    name: CUSTOMER_SESSION_COOKIE,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: 0,
    path: "/",
  };
}

export function clearAdminSessionCookie() {
  return {
    name: ADMIN_SESSION_COOKIE,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: 0,
    path: "/",
  };
}

export function sessionCookie(token: string) {
  return {
    name: CUSTOMER_SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: SESSION_TTL_SECONDS,
    path: "/",
  };
}
