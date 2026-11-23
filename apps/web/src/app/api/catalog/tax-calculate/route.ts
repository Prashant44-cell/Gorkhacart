import { NextRequest, NextResponse } from "next/server";
import { calculateNepalTax } from "@gorkhakart/shared";

export async function POST(request: NextRequest) {
  try {
    const { category, basePrice } = await request.json();
    const result = calculateNepalTax(category || "General Merchandise", Number(basePrice) || 0);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to calculate tax" },
      { status: 500 }
    );
  }
}
