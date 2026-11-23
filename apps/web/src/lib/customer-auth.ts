import { NextRequest, NextResponse } from "next/server";
import {
  createSession,
  customerSessionCookie,
  revokeCustomerSession,
} from "./session";
import {
  isSupabaseConfigured,
  getSiteUrl,
} from "./supabase/config";
import {
  createRouteClient,
  applySupabaseCookies,
} from "./supabase/server";

export async function customerAuth(
  request: NextRequest,
  action: "login" | "signup" | "register"
) {
  // 1. Origin verification (CSRF mitigation)
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  // 2. Request body parsing
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // 3. Strict payload validation
  const isSignup = action === "signup" || action === "register";

  if (
    typeof body?.email !== "string" ||
    typeof body?.password !== "string" ||
    body.password.length > 128 ||
    (isSignup && typeof body?.name !== "string")
  ) {
    return NextResponse.json({ error: "Please provide valid account details." }, { status: 400 });
  }

  const cleanEmail = body.email.trim().toLowerCase();
  const cleanPassword = body.password;
  const cleanName = isSignup ? body.name.trim() : "";

  // Email format validation
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 254) {
    return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
  }

  // Password length enforcement
  if (isSignup && cleanPassword.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  }
  if (!cleanPassword) {
    return NextResponse.json({ error: "Password is required." }, { status: 400 });
  }

  // Name length enforcement for signup
  if (isSignup && (cleanName.length < 2 || cleanName.length > 100)) {
    return NextResponse.json({ error: "Name must be between 2 and 100 characters." }, { status: 400 });
  }

  // 4. Supabase Auth Path
  if (isSupabaseConfigured()) {
    try {
      const routeContext = createRouteClient(request);
      if (!routeContext) {
        return NextResponse.json(
          { error: "Authentication is temporarily unavailable. Please try again." },
          { status: 503 }
        );
      }
      const { client: supabase, outCookies } = routeContext;
      const siteUrl = getSiteUrl();

      if (isSignup) {
        // Enforce customer role strictly: client-supplied role is discarded
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: cleanPassword,
          options: {
            data: {
              name: cleanName,
              role: "customer",
            },
            emailRedirectTo: `${siteUrl}/auth/callback`,
          },
        });

        if (error) {
          const msg = error.message || "";
          const status = (error as any).status || 400;
          if (
            msg.toLowerCase().includes("already registered") ||
            msg.toLowerCase().includes("already exists") ||
            (error as any).code === "user_already_exists" ||
            status === 422
          ) {
            return NextResponse.json(
              { error: "An account with this email already exists. Please log in with your password." },
              { status: 409 }
            );
          }
          if (status === 429) {
            return NextResponse.json(
              { error: "Too many authentication attempts. Please try again shortly." },
              { status: 429 }
            );
          }
          return NextResponse.json({ error: msg || "Unable to create account." }, { status: 400 });
        }

        // Check if user identity is duplicate (Supabase returns empty identities array when user already exists)
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          return NextResponse.json(
            { error: "An account with this email already exists. Please log in with your password." },
            { status: 409 }
          );
        }

        const user = data.user;
        if (!user?.id || !user.email) {
          return NextResponse.json(
            { error: "Account could not be created. Please try again." },
            { status: 400 }
          );
        }

        const safeUser = {
          id: user.id,
          name: cleanName,
          email: user.email,
          role: "customer" as const,
        };

        // If email confirmation is required, session may not be issued yet
        if (!data.session) {
          const response = NextResponse.json(
            {
              success: true,
              user: safeUser,
              requiresConfirmation: true,
              message: "Account created! Please check your email to verify your account before logging in.",
            },
            { status: 201 }
          );
          applySupabaseCookies(response, outCookies);
          response.headers.set("Cache-Control", "no-store");
          return response;
        }

        // Active session: set local customer session cookies & Supabase SSR cookies
        revokeCustomerSession(request);
        const { token } = createSession(safeUser);
        const response = NextResponse.json({ success: true, user: safeUser }, { status: 201 });
        applySupabaseCookies(response, outCookies);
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
      } else {
        // action === "login"
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: cleanPassword,
        });

        if (error) {
          const msg = error.message || "";
          if (msg.toLowerCase().includes("email not confirmed")) {
            return NextResponse.json(
              { error: "Please verify your email address before signing in." },
              { status: 401 }
            );
          }
          // Generic 401 prevents account enumeration
          return NextResponse.json(
            { error: "Invalid email or password" },
            { status: 401 }
          );
        }

        const user = data.user;
        if (!user?.id || !user.email) {
          return NextResponse.json(
            { error: "Invalid email or password" },
            { status: 401 }
          );
        }

        const userName =
          user.user_metadata?.name ||
          user.user_metadata?.full_name ||
          user.email.split("@")[0];

        const safeUser = {
          id: user.id,
          name: userName,
          email: user.email,
          role: "customer" as const,
        };

        revokeCustomerSession(request);
        const { token } = createSession(safeUser);
        const response = NextResponse.json({ success: true, user: safeUser }, { status: 200 });
        applySupabaseCookies(response, outCookies);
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
      }
    } catch (err) {
      console.error(
        `[CustomerAuth] Supabase authentication error during ${action}:`,
        err instanceof Error ? err.message : String(err)
      );
      return NextResponse.json(
        { error: "Authentication is temporarily unavailable. Please try again." },
        { status: 503 }
      );
    }
  }

  // 5. Unconfigured Supabase Fallback / Legacy API Handler
  // If an external API_URL is configured (e.g. during test runner mock), attempt upstream
  if (process.env.API_URL) {
    try {
      const apiAction = action === "register" ? "signup" : action;
      const upstream = await fetch(`${process.env.API_URL}/api/auth/${apiAction}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          password: cleanPassword,
          name: cleanName,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });

      if (!upstream.ok) {
        let upstreamError = "";
        try {
          const errJson = await upstream.json();
          upstreamError = errJson.error || "";
        } catch {
          // ignore json parse error
        }
        console.error(
          `[CustomerAuth] Upstream returned status ${upstream.status} during ${action}: ${
            upstreamError || "(no error payload)"
          }`
        );
        const isClientError = upstream.status >= 400 && upstream.status < 500;
        const status = isClientError ? upstream.status : 503;
        let error: string;
        if (status === 503) {
          error = "Authentication is temporarily unavailable. Please try again.";
        } else if (status === 409) {
          error = upstreamError || "An account with this email already exists. Please log in with your password.";
        } else if (status === 404) {
          error = upstreamError || "Authentication endpoint not found.";
        } else {
          error = upstreamError || "Invalid email or password";
        }
        return NextResponse.json({ error }, { status });
      }

      const { user } = await upstream.json();
      if (!user?.id || !user.email || !user.name || user.role !== "customer") {
        return NextResponse.json({ error: "Customer account required." }, { status: 403 });
      }
      const safeUser = { id: user.id, name: user.name, email: user.email, role: "customer" as const };
      revokeCustomerSession(request);
      const { token } = createSession(safeUser);
      const response = NextResponse.json({ success: true, user: safeUser });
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
      console.error(
        `[CustomerAuth] Network or internal error during ${action}: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
      return NextResponse.json(
        { error: "Authentication is temporarily unavailable. Please try again." },
        { status: 503 }
      );
    }
  }

  // Truthful error when Supabase is not configured and no upstream exists
  console.error(
    `[CustomerAuth] Supabase configuration missing: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are not set in environment.`
  );
  return NextResponse.json(
    { error: "Authentication is temporarily unavailable. Please try again." },
    { status: 503 }
  );
}
