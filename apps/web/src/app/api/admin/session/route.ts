import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/session";

export function GET(request: NextRequest) {
  const session = getAdminSession(request);
  const user = session
    ? { id: session.id, name: session.name, email: session.email, role: session.role }
    : null;
  return NextResponse.json({ user }, { headers: { "Cache-Control": "no-store" } });
}
