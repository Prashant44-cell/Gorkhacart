import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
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

  const password = typeof body?.password === "string" ? body.password : "";
  if (!password || password.length < 8) {
    return NextResponse.json(
      { error: "New password must be at least 8 characters in length." },
      { status: 400 }
    );
  }
  if (password.length > 72) {
    return NextResponse.json(
      { error: "Password cannot exceed 72 characters." },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Password reset service is temporarily unavailable." },
      { status: 503 }
    );
  }

  try {
    const routeContext = createRouteClient(request);
    if (!routeContext) {
      return NextResponse.json(
        { error: "Password reset service is temporarily unavailable." },
        { status: 503 }
      );
    }

    const { client, outCookies } = routeContext;
    const { data: { user }, error: userError } = await client.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: "Your password reset session has expired or is invalid. Please request a new link." },
        { status: 401 }
      );
    }

    const { error: updateError } = await client.auth.updateUser({ password });
    if (updateError) {
      console.warn("[ResetPassword] Provider rejected password update:", updateError.message);
      return NextResponse.json({ error: "Unable to update password. Please try again." }, { status: 400 });
    }

    const response = NextResponse.json({
      success: true,
      message: "Your password has been successfully updated. You may now sign in.",
    });
    applySupabaseCookies(response, outCookies);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (err) {
    console.error("[ResetPassword] Error updating password:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred while resetting your password." },
      { status: 500 }
    );
  }
}
