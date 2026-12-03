import { NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { webCatalogStore } from "@/lib/catalog-store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const categories = webCatalogStore.getActiveCategories();
    return NextResponse.json(
      {
        success: true,
        data: categories,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, private",
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: publicApiError(error, "Failed to load categories"),
      },
      { status: 500 }
    );
  }
}
