import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { getSupabaseConfig, isSupabaseConfigured } from "./config";

/**
 * Middleware session updater for Supabase Auth in Next.js App Router.
 * Refreshes session tokens if expired and persists updated auth cookies.
 * Does NOT touch or invalidate admin session cookies (`gk_admin_session`).
 */
export async function updateSession(request: NextRequest, response: NextResponse): Promise<NextResponse> {
  if (!isSupabaseConfigured()) {
    return response;
  }

  try {
    const { url, anonKey } = getSupabaseConfig();

    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    });

    // Refresh token if needed by validating user identity
    await supabase.auth.getUser();
  } catch (err) {
    // Session refresh failures should not block public browsing or storefront views
    console.warn("[Supabase] Middleware session refresh failed:", err instanceof Error ? err.message : String(err));
  }

  return response;
}
