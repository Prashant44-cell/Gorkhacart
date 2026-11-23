import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json(
    { error: "Facebook sign-in is disabled. Please use your email and password." },
    { status: 410 }
  );
}

export function POST() {
  return NextResponse.json(
    { error: "Facebook sign-in is disabled. Please use your email and password." },
    { status: 410 }
  );
}
