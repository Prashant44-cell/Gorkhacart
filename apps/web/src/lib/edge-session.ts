import type { NextRequest } from "next/server";
import { createDecipheriv, createHash } from "node:crypto";

export const CUSTOMER_SESSION_COOKIE = "gk_customer_session";
export const ADMIN_SESSION_COOKIE = "gk_admin_session";
export const LEGACY_SESSION_COOKIE = "gk_session";

const SESSION_COOKIE = LEGACY_SESSION_COOKIE;

export type EdgeSessionRole = "customer" | "admin";

export interface EdgeCustomerSession {
  id: string;
  name: string;
  email: string;
  role: "customer";
  sellerId?: string;
  expiresAt: number;
}

export interface EdgeAdminSession {
  id: string;
  name: string;
  email: string;
  role: "admin";
  sellerId?: string;
  pwdHash?: string;
  expiresAt: number;
}

export type EdgeSession = EdgeCustomerSession | EdgeAdminSession;

export function getAdminPasswordFingerprint(): string {
  const hash = process.env.ADMIN_PASSWORD_HASH || "";
  return createHash("sha256").update(hash).digest("hex").slice(0, 16);
}

function key(): Buffer | null {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) return null;
  return createHash("sha256").update(secret).digest();
}

/**
 * Edge-safe session unsealer without any Node.js filesystem dependencies.
 * Parses and verifies genuine AES-256-GCM tokens synchronously in memory.
 */
export function unsealEdge(token: string): EdgeSession | null {
  if (!token || typeof token !== "string" || token.length > 8192) return null;
  const k = key();
  if (!k) return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const [iv, tag, encrypted] = parts.map(p => Buffer.from(p, "base64url"));
    if (iv.length !== 12 || tag.length !== 16) return null;

    const decipher = createDecipheriv("aes-256-gcm", k, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
    const session = JSON.parse(decrypted) as EdgeSession;

    if (
      !session ||
      typeof session.id !== "string" ||
      typeof session.email !== "string" ||
      typeof session.name !== "string" ||
      !["customer", "admin"].includes(session.role) ||
      !Number.isFinite(session.expiresAt) ||
      session.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    if (
      session.role === "admin" &&
      process.env.ADMIN_EMAIL &&
      session.email.trim().toLowerCase() !== process.env.ADMIN_EMAIL.trim().toLowerCase()
    ) {
      return null;
    }

    if (
      session.role === "admin" &&
      process.env.ADMIN_PASSWORD_HASH &&
      (session as EdgeAdminSession).pwdHash !== getAdminPasswordFingerprint()
    ) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

/**
 * Web Crypto asynchronous unsealer for standard Edge / Web API runtimes.
 */
export async function unsealEdgeWebCrypto(token: string): Promise<EdgeSession | null> {
  if (!token || typeof token !== "string" || token.length > 8192) return null;
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;

  try {
    const base64UrlToBytes = (base64url: string): Uint8Array => {
      const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
      const pad = base64.length % 4;
      const padded = pad ? base64 + "=".repeat(4 - pad) : base64;
      const binary = atob(padded);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return bytes;
    };

    const iv = base64UrlToBytes(parts[0]);
    const tag = base64UrlToBytes(parts[1]);
    const ciphertext = base64UrlToBytes(parts[2]);
    if (iv.length !== 12 || tag.length !== 16) return null;

    const keyBytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
    const cryptoKey = await crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["decrypt"]);

    const combined = new Uint8Array(ciphertext.length + tag.length);
    combined.set(ciphertext, 0);
    combined.set(tag, ciphertext.length);

    const decryptedBuffer = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv as BufferSource, tagLength: 128 },
      cryptoKey,
      combined as BufferSource
    );

    const jsonString = new TextDecoder().decode(decryptedBuffer);
    const session = JSON.parse(jsonString) as EdgeSession;

    if (
      !session ||
      typeof session.id !== "string" ||
      typeof session.email !== "string" ||
      typeof session.name !== "string" ||
      !["customer", "admin"].includes(session.role) ||
      !Number.isFinite(session.expiresAt) ||
      session.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    if (
      session.role === "admin" &&
      process.env.ADMIN_EMAIL &&
      session.email.trim().toLowerCase() !== process.env.ADMIN_EMAIL.trim().toLowerCase()
    ) {
      return null;
    }

    if (
      session.role === "admin" &&
      process.env.ADMIN_PASSWORD_HASH &&
      (session as EdgeAdminSession).pwdHash !== getAdminPasswordFingerprint()
    ) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

/**
 * Extracts dedicated customer session from NextRequest cookies in Edge runtime.
 */
export function getEdgeCustomerSession(request: NextRequest): EdgeCustomerSession | null {
  const token =
    request.cookies.get(CUSTOMER_SESSION_COOKIE)?.value ||
    request.cookies.get(LEGACY_SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = unsealEdge(token);
  return session && session.role === "customer" ? (session as EdgeCustomerSession) : null;
}

/**
 * Extracts dedicated admin session from NextRequest cookies in Edge runtime.
 */
export function getEdgeAdminSession(request: NextRequest): EdgeAdminSession | null {
  const token =
    request.cookies.get(ADMIN_SESSION_COOKIE)?.value ||
    request.cookies.get(LEGACY_SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = unsealEdge(token);
  return session && session.role === "admin" ? (session as EdgeAdminSession) : null;
}

/**
 * Returns "admin" if a valid admin session is present on the request, else null.
 */
export function getEdgeAdminSessionRole(request: NextRequest): "admin" | null {
  return getEdgeAdminSession(request)?.role ?? null;
}

/**
 * Returns "customer" if a valid customer session is present on the request, else null.
 */
export function getEdgeCustomerSessionRole(request: NextRequest): "customer" | null {
  return getEdgeCustomerSession(request)?.role ?? null;
}

/**
 * Extracts session from NextRequest cookies synchronously in Edge runtime.
 */
export function getEdgeSession(request: NextRequest): EdgeSession | null {
  const pathname = request.nextUrl?.pathname || "";
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    return getEdgeAdminSession(request) || getEdgeCustomerSession(request);
  }
  return getEdgeCustomerSession(request) || getEdgeAdminSession(request);
}

/**
 * Returns the session role ("customer" | "admin" | null) for the given request.
 */
export function getEdgeSessionRole(request: NextRequest): EdgeSessionRole | null {
  return getEdgeSession(request)?.role ?? null;
}
