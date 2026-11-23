import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "healthy",
    service: "Gorkhacart Storefront & API",
    platform: "Made in Nepal 🇳🇵",
    timestamp: new Date().toISOString(),
    catalogSize: 8,
    currency: "NPR (Rs.)",
  });
}
