import { scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { NextRequest, NextResponse } from "next/server";
import {
  adminSessionCookie,
  createSession,
  getAdminPasswordFingerprint,
  revokeAdminSession,
} from "@/lib/session";

const derive = promisify(scrypt);

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  try {
    const { email, password } = await request.json();
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !password ||
      password.length > 128
    ) {
      return NextResponse.json({ error: "Invalid administrator credentials." }, { status: 401 });
    }
    const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const parts = process.env.ADMIN_PASSWORD_HASH?.split(":");
    if (
      !configuredEmail ||
      !parts ||
      parts.length !== 2 ||
      !/^[a-f0-9]{32,128}$/i.test(parts[0]) ||
      !/^[a-f0-9]{128}$/i.test(parts[1])
    ) {
      return NextResponse.json({ error: "Administrator sign-in is unavailable." }, { status: 503 });
    }
    const expected = Buffer.from(parts[1], "hex");
    const actual = (await derive(password, parts[0], 64)) as Buffer;
    if (!timingSafeEqual(actual, expected) || email.trim().toLowerCase() !== configuredEmail) {
      console.info("[auth] Administrator sign-in rejected");
      return NextResponse.json({ error: "Invalid administrator credentials." }, { status: 401 });
    }

    // Revoke ONLY prior admin session; customer session remains completely untouched!
    revokeAdminSession(request);

    const pwdHash = getAdminPasswordFingerprint();
    const adminUser = {
      id: "store-admin",
      name: "Administrator",
      email: configuredEmail,
      role: "admin" as const,
      pwdHash,
    };
    const { token } = createSession(adminUser);
    const safeUser = {
      id: adminUser.id,
      name: adminUser.name,
      email: adminUser.email,
      role: adminUser.role,
    };
    const response = NextResponse.json({ success: true, user: safeUser });
    response.cookies.set(adminSessionCookie(token));
    response.headers.set("Cache-Control", "no-store");
    console.info("[auth] Administrator signed in");
    return response;
  } catch {
    return NextResponse.json(
      { error: "Administrator sign-in could not be completed." },
      { status: 503 }
    );
  }
}
