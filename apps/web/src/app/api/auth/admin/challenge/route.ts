import { NextResponse } from "next/server";
export function POST() { return NextResponse.json({ error: "Wallet sign-in is disabled." }, { status: 403 }); }
