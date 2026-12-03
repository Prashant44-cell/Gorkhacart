import type {
  Product,
  ProductOffer,
  ProductRatingSummary,
  ProductReview,
  ProductVariant,
} from "@gorkhakart/shared";
import { webCatalogStore } from "@/lib/catalog-store";
import { resolveCartDeliveryCareRules } from "@/lib/delivery-care";
import { listOffers } from "./offers";
import { listProductReviews } from "./reviews";
import { getRelatedProductsDeterministic } from "./related";

export interface PublicProductBundle {
  product: Product;
  variants: Array<
    ProductVariant & {
      stockStatus: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
    }
  >;
  activeOffers: ProductOffer[];
  ratingSummary: ProductRatingSummary;
  reviews: ProductReview[];
  reviewsTotal: number;
  deliveryCare: {
    deliveryEligible: boolean;
    fragile: boolean;
    insured: boolean;
    hubToDoorRequested: boolean;
    careLevel: string;
    summary: string;
  };
  relatedProducts: Product[];
}

export function computeStockStatus(
  stock: number
): "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" {
  if (!Number.isFinite(stock) || stock <= 0) return "OUT_OF_STOCK";
  if (stock <= 5) return "LOW_STOCK";
  return "IN_STOCK";
}

export function getPublicProductBundle(
  idOrSkuOrSlug: string,
  options?: { includeInactive?: boolean; relatedLimit?: number }
): PublicProductBundle | null {
  const product = webCatalogStore.getProductByIdOrSku(
    idOrSkuOrSlug,
    Boolean(options?.includeInactive)
  );
  if (!product) return null;

  const activeVariants = (product.variants || [])
    .filter((v) => !v.deletedAt && v.isActive !== false)
    .map((v) => ({
      ...v,
      price: v.price ?? product.basePrice,
      stockStatus: computeStockStatus(v.stock),
    }));

  const activeOffers = listOffers({
    productId: product.id,
    activeOnly: true,
  });

  const reviewsPage = listProductReviews({
    productId: product.id,
    page: 1,
    pageSize: 6,
    sort: "newest",
  });

  const baseCare = resolveCartDeliveryCareRules([
    {
      product: {
        id: product.id,
        name: product.name,
        category: product.category,
        subcategory: product.subcategory,
        brand: product.brand,
        description: product.description,
        basePrice: product.basePrice,
        specs: product.specs,
        fragile: product.fragile,
        sensitive: product.sensitive,
        requiresInsurance: product.requiresInsurance,
        hubToDoor: product.hubToDoorRequired,
      },
      quantity: 1,
    },
  ]);

  const deliveryCare = {
    deliveryEligible: product.deliveryEligible !== false,
    fragile: product.fragile !== undefined ? product.fragile : baseCare.fragile,
    insured:
      product.requiresInsurance !== undefined ? product.requiresInsurance : baseCare.insured,
    hubToDoorRequested:
      product.hubToDoorRequired !== undefined
        ? product.hubToDoorRequired
        : baseCare.hubToDoorRequested,
    careLevel: baseCare.careLevel,
    summary: baseCare.summary,
  };

  const relatedProducts = getRelatedProductsDeterministic(
    product.id,
    options?.relatedLimit ?? 4
  );

  const enrichedProduct: Product = {
    ...product,
    variants: activeVariants,
    offers: activeOffers,
    ratingSummary: reviewsPage.summary,
    rating: reviewsPage.summary.averageRating,
    reviewCount: reviewsPage.summary.reviewCount,
    reviews: reviewsPage.items,
  };

  return {
    product: enrichedProduct,
    variants: activeVariants,
    activeOffers,
    ratingSummary: reviewsPage.summary,
    reviews: reviewsPage.items,
    reviewsTotal: reviewsPage.total,
    deliveryCare,
    relatedProducts,
  };
}
