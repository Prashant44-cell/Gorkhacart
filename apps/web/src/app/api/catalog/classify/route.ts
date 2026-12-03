import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { classifyItem } from "@gorkhakart/shared";

export async function POST(request: NextRequest) {
  try {
    const { name, description, basePrice } = await request.json();
    const result = classifyItem(name || "", description || "", Number(basePrice) || 1000);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to classify item") },
      { status: 500 }
    );
  }
}
