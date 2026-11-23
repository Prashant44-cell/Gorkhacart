import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { getSupabaseConfig, isSupabaseConfigured } from "./config";

export interface OutgoingCookie {
  name: string;
  value: string;
  options: CookieOptions;
}

/**
 * Server client for Server Components, Server Actions, and async server contexts.
 * Reads and sets cookies using Next.js `await cookies()`.
 */
export async function createClient() {
  if (!isSupabaseConfigured()) {
    return null;
  }
  const { url, anonKey } = getSupabaseConfig();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Can occur if called from a Server Component where setting cookies is restricted.
          // This is expected and handled by middleware / route handlers.
        }
      },
    },
  });
}

/**
 * Route handler client that inspects NextRequest cookies and collects any
 * session tokens/chunks that need to be set on the final NextResponse.
 */
export function createRouteClient(
  request: NextRequest,
  outCookies: OutgoingCookie[] = []
) {
  if (!isSupabaseConfigured()) {
    return null;
  }
  const { url, anonKey } = getSupabaseConfig();

  const client = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach((c) => outCookies.push(c));
      },
    },
  });

  return { client, outCookies };
}

/**
 * Helper to apply collected Supabase SSR cookies to an outgoing NextResponse.
 */
export function applySupabaseCookies(
  response: NextResponse,
  outCookies: OutgoingCookie[]
) {
  for (const { name, value, options } of outCookies) {
    response.cookies.set({ name, value, ...options });
  }
  return response;
}

/**
 * Creates an administrative Supabase client using SUPABASE_SERVICE_ROLE_KEY.
 * Only available on the server and strictly prohibited from exposing to browsers.
 */
export function createAdminClient() {
  const { url, serviceRoleKey } = getSupabaseConfig();
  if (!serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is required to initialize an administrative client.");
  }
  return createServerClient(url, serviceRoleKey, {
    cookies: {
      getAll() {
        return [];
      },
      setAll() {},
    },
  });
}
