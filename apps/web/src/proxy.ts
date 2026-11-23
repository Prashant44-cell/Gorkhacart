import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getEdgeAdminSessionRole } from "@/lib/edge-session";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (/(^|\/)\.(?:env|git|gorkhakart_data|aws|codex)(\/|\.|$)/i.test(pathname)) return new NextResponse(null, { status: 404 });
  if (pathname === "/seller" || pathname.startsWith("/seller/") || pathname === "/api/sellers" || pathname.startsWith("/api/sellers/") || pathname.startsWith("/api/admin/sellers")) {
    return new NextResponse(null, { status: 404 });
  }
  if (pathname.startsWith("/api/") && !["GET", "HEAD", "OPTIONS"].includes(request.method) &&
      request.headers.get("origin") !== request.nextUrl.origin) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  if (pathname.startsWith("/api/auth/")) {
    const ip = process.env.TRUST_PROXY === "true" ? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown" : "local";
    const rate = checkRateLimit(`auth:${ip}`, { windowMs: 60000, max: 30 });
    if (!rate.success) return NextResponse.json({ error: "Too many authentication requests. Try again shortly." }, { status: 429, headers: { "Retry-After": "60" } });
  }
  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/")) {
    const role = getEdgeAdminSessionRole(request);
    if (role !== "admin") {
      return pathname.startsWith("/api/") ? NextResponse.json({ error: "Administrator authorization required." }, { status: 403 }) : NextResponse.redirect(new URL("/admin-login", request.url));
    }
  }
  const response = NextResponse.next();
  if (pathname.startsWith("/api/auth/") || pathname.startsWith("/api/admin/") || pathname.startsWith("/api/orders/") || pathname === "/profile" || pathname.startsWith("/admin")) response.headers.set("Cache-Control", "no-store, private");
  return response;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
