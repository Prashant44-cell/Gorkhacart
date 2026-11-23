import { NextRequest, NextResponse } from "next/server";
import { webCatalogStore } from "@/lib/catalog-store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    // Default public lookup: excludes inactive/archived products
    const product = webCatalogStore.getProductByIdOrSku(id, false);

    if (!product) {
      return NextResponse.json(
        {
          success: false,
          error: `Product with identifier '${id}' not found.`,
        },
        {
          status: 404,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate, private",
          },
        }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: { ...product, sellerShop: undefined },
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
        error: error.message || "Failed to retrieve product details",
      },
      { status: 500 }
    );
  }
}
