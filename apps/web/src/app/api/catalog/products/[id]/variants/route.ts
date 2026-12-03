import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { webCatalogStore } from "@/lib/catalog-store";
import { computeStockStatus } from "@/lib/product-system/presenter";
import { PersistenceError } from "@/lib/product-system/storage";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const product = webCatalogStore.getProductByIdOrSku(id, false);
    if (!product) {
      return NextResponse.json(
        { success: false, error: `Product '${id}' not found.` },
        { status: 404 }
      );
    }

    const variants = (product.variants || [])
      .filter((v) => !v.deletedAt && v.isActive !== false)
      .map((v) => ({
        ...v,
        price: v.price ?? product.basePrice,
        stockStatus: computeStockStatus(v.stock),
      }));

    return NextResponse.json(
      {
        success: true,
        data: {
          productId: product.id,
          variants,
        },
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to load variants") },
      { status: 500 }
    );
  }
}
