import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createRouteClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  // 1. First check local sealed customer session cookie
  const session = getCustomerSession(request);
  if (session) {
    const user = {
      id: session.id,
      name: session.name,
      email: session.email,
      role: session.role,
    };
    return NextResponse.json({ user }, { headers: { "Cache-Control": "no-store" } });
  }

  // 2. If Supabase is configured and local cookie expired, check Supabase SSR session
  if (isSupabaseConfigured()) {
    try {
      const routeContext = createRouteClient(request);
      if (routeContext) {
        const { data: { user } } = await routeContext.client.auth.getUser();
        if (user?.id && user.email) {
          const safeUser = {
            id: user.id,
            name:
              user.user_metadata?.name ||
              user.user_metadata?.full_name ||
              user.email.split("@")[0],
            email: user.email,
            role: "customer" as const,
          };
          return NextResponse.json({ user: safeUser }, { headers: { "Cache-Control": "no-store" } });
        }
      }
    } catch {
      // Fall through to null session
    }
  }

  return NextResponse.json({ user: null }, { headers: { "Cache-Control": "no-store" } });
}
