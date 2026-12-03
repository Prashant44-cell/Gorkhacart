import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { webCatalogStore } from "@/lib/catalog-store";
import { evaluateLineOffer, listOffers } from "@/lib/product-system/offers";
import { PersistenceError } from "@/lib/product-system/storage";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const variantId = searchParams.get("variantId") || undefined;
    const paymentMethod = searchParams.get("paymentMethod") || undefined;
    const subtotalParam = searchParams.get("subtotal");

    const product = webCatalogStore.getProductByIdOrSku(id, false);
    if (!product) {
      return NextResponse.json({ success: false, error: "Product not found." }, { status: 404 });
    }

    const activeOffers = listOffers({
      productId: product.id,
      variantId,
      activeOnly: true,
      paymentMethod,
    });

    const preview =
      subtotalParam && Number.isFinite(Number(subtotalParam))
        ? evaluateLineOffer({
            productId: product.id,
            variantId,
            lineSubtotalNpr: Number(subtotalParam),
            paymentMethod: paymentMethod || "cod",
          })
        : null;

    return NextResponse.json(
      {
        success: true,
        data: {
          productId: product.id,
          offers: activeOffers,
          preview,
        },
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (error instanceof PersistenceError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to load offers") },
      { status: 500 }
    );
  }
}
