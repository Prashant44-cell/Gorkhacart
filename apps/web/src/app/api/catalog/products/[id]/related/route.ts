import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { webCatalogStore } from "@/lib/catalog-store";
import { getRelatedProductsDeterministic } from "@/lib/product-system/related";
import { PersistenceError } from "@/lib/product-system/storage";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const limit = Math.max(1, Math.min(12, parseInt(searchParams.get("limit") || "4", 10) || 4));

    const product = webCatalogStore.getProductByIdOrSku(id, false);
    if (!product) {
      return NextResponse.json({ success: false, error: "Product not found." }, { status: 404 });
    }

    const related = getRelatedProductsDeterministic(product.id, limit).map((p) => {
      const copy = { ...p };
      delete copy.sellerShop;
      return copy;
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          productId: product.id,
          items: related,
        },
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to load related products") },
      { status: 500 }
    );
  }
}
