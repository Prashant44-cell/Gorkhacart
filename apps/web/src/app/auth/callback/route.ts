import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured, getSiteUrl } from "@/lib/supabase/config";
import { createRouteClient, applySupabaseCookies } from "@/lib/supabase/server";
import { createSession, customerSessionCookie, revokeCustomerSession } from "@/lib/session";

/**
 * Supabase Auth Callback Route Handler.
 * Exchanges authentication codes (email confirmation, password recovery PKCE)
 * for authenticated sessions and redirects the customer to their intended destination.
 */
export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const rawNext = requestUrl.searchParams.get("next") || "/profile";
  const authError = requestUrl.searchParams.get("error");
  const errorDescription = requestUrl.searchParams.get("error_description");

  // Prevent open redirect attacks: only allow local relative paths
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/profile";
  const siteUrl = getSiteUrl();

  if (authError) {
    console.warn(`[AuthCallback] Supabase returned error: ${authError} - ${errorDescription}`);
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(errorDescription || authError)}`, siteUrl)
    );
  }

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=missing_auth_code", siteUrl));
  }

  if (!isSupabaseConfigured()) {
    console.error("[AuthCallback] Supabase is not configured.");
    return NextResponse.redirect(new URL("/login?error=auth_unavailable", siteUrl));
  }

  try {
    const routeContext = createRouteClient(request);
    if (!routeContext) {
      return NextResponse.redirect(new URL("/login?error=auth_unavailable", siteUrl));
    }

    const { client, outCookies } = routeContext;
    const { data, error } = await client.auth.exchangeCodeForSession(code);

    if (error || !data.user) {
      console.error("[AuthCallback] exchangeCodeForSession failed:", error?.message);
      return NextResponse.redirect(
        new URL(
          `/login?error=${encodeURIComponent(
            error?.message || "Invalid or expired authentication link. Please try again."
          )}`,
          siteUrl
        )
      );
    }

    const user = data.user;
    const userName =
      user.user_metadata?.name ||
      user.user_metadata?.full_name ||
      user.email?.split("@")[0] ||
      "Customer";

    const safeUser = {
      id: user.id,
      name: userName,
      email: user.email!,
      role: "customer" as const,
    };

    // Prepare redirect response
    const redirectUrl = new URL(next, siteUrl);
    const response = NextResponse.redirect(redirectUrl);

    // Apply Supabase session cookies
    applySupabaseCookies(response, outCookies);

    // Establish local sealed customer session for zero-friction order and profile access
    revokeCustomerSession(request);
    const { token } = createSession(safeUser);
    response.cookies.set(customerSessionCookie(token));
    response.cookies.set({
      name: "gk_session",
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 8 * 60 * 60,
      path: "/",
    });
    response.headers.set("Cache-Control", "no-store");

    return response;
  } catch (err) {
    console.error("[AuthCallback] Unexpected error:", err);
    return NextResponse.redirect(
      new URL("/login?error=auth_callback_unexpected", siteUrl)
    );
  }
}
