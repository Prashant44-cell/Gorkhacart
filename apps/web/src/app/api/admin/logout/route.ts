import { NextRequest, NextResponse } from "next/server";
import { clearAdminSessionCookie, revokeAdminSession } from "@/lib/session";

export function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  // Revoke and clear ONLY admin session
  revokeAdminSession(request);
  const response = NextResponse.json({ success: true });
  response.cookies.set(clearAdminSessionCookie());
  // Also clear legacy session cookie if present
  response.cookies.set("gk_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return response;
}
