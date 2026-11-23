import { NextRequest, NextResponse } from "next/server";
import { clearCustomerSessionCookie, revokeCustomerSession } from "@/lib/session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createRouteClient, applySupabaseCookies } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  // Revoke and clear ONLY customer session (Admin session remains untouched)
  revokeCustomerSession(request);

  const response = NextResponse.json({ success: true });
  response.cookies.set(clearCustomerSessionCookie());
  response.cookies.set("gk_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });

  // If Supabase Auth is active, sign out via Supabase client to clear auth tokens
  if (isSupabaseConfigured()) {
    try {
      const routeContext = createRouteClient(request);
      if (routeContext) {
        await routeContext.client.auth.signOut();
        applySupabaseCookies(response, routeContext.outCookies);
      }
    } catch (err) {
      console.warn("[CustomerAuth] Supabase sign out error:", err);
    }
  }

  response.headers.set("Cache-Control", "no-store");
  return response;
}
