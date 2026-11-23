import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured, getSiteUrl } from "@/lib/supabase/config";
import { createRouteClient, applySupabaseCookies } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    console.error("[ForgotPassword] Supabase Auth is not configured in environment.");
    return NextResponse.json(
      { error: "Password recovery service is temporarily unavailable. Please try again later." },
      { status: 503 }
    );
  }

  try {
    const routeContext = createRouteClient(request);
    if (!routeContext) {
      return NextResponse.json(
        { error: "Password recovery is temporarily unavailable." },
        { status: 503 }
      );
    }

    const siteUrl = getSiteUrl();
    const { client, outCookies } = routeContext;
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
    });

    if (error) {
      console.warn(`[ForgotPassword] Reset password attempt failed for ${email}:`, error.message);
      // To prevent user enumeration attacks, we do not expose whether the user exists or not,
      // unless it's a rate-limit error.
      if ((error as any).status === 429) {
        return NextResponse.json(
          { error: "Too many password reset requests. Please wait a few minutes before trying again." },
          { status: 429 }
        );
      }
    }

    const response = NextResponse.json({
      success: true,
      message: "If an account exists for this email, you will receive password reset instructions shortly.",
    });
    applySupabaseCookies(response, outCookies);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (err) {
    console.error("[ForgotPassword] Server error:", err);
    return NextResponse.json(
      { error: "Failed to process password recovery request. Please try again." },
      { status: 500 }
    );
  }
}
