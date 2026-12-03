import { z } from "zod";

export interface NepalTaxInfo {
  category: string;
  basePrice: number;
  vatRate: number; // e.g. 0.13 or 0.00
  vatAmount: number;
  exciseRate: number; // e.g. 0.05 or 0.10 or 0.00
  exciseAmount: number;
  totalTax: number;
  customerMrp: number;
  isVatExempt: boolean;
  legalBasis: string;
  irdHsCode: string;
  taxNotes: string;
}

export interface SellerShop {
  id: string;
  name: string;
  ownerName: string;
  email: string;
  phone: string;
  city: string;
  panNumber: string;
  category: string;
  rating?: number;
  verified?: boolean;
}

export interface ProductVariant {
  id: string;
  productId?: string;
  name: string; // e.g. "Space Grey / 256GB"
  sku: string;
  price?: number; // overrides basePrice if present (selling price in NPR)
  compareAtPrice?: number;
  stock: number;
  imageId?: string;
  imageUrl?: string;
  isActive?: boolean;
  deletedAt?: string | null;
  options: Record<string, string>; // e.g. { Color: "Space Grey", Storage: "256GB" }
  warehouseStocks?: Array<{
    warehouseId: string;
    warehouseName?: string;
    availableQuantity: number;
    reservedQuantity: number;
    damagedQuantity: number;
  }>;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductImageRecord {
  id: string;
  productId?: string;
  variantId?: string | null;
  url: string;
  altText: string;
  sortOrder: number;
  width?: number;
  height?: number;
  mimeType?: string;
  sizeBytes?: number;
  copyrightSource?: string;
  isPrimary: boolean;
  createdAt?: string;
}

export interface ProductSpecificationRow {
  id?: string;
  specificationGroup: string;
  specificationKey: string;
  specificationValue: string;
  sortOrder: number;
}

export interface ProductBoxContentRow {
  id?: string;
  itemName: string;
  quantity: number;
  sortOrder: number;
}

export interface ProductWarrantyDetails {
  id?: string;
  durationMonths: number;
  provider: string;
  coverage: string;
  exclusions?: string;
  instructions?: string;
  documentUrl?: string;
}

export type OfferPaymentMethod = "all" | "cod" | "esewa" | "khalti" | "fonepay" | "card";
export type ProductOfferType =
  | "PERCENT_DISCOUNT"
  | "FLAT_DISCOUNT"
  | "CASHBACK_PERCENT"
  | "CASHBACK_FLAT"
  | "INSTANT_DISCOUNT";

export interface ProductOffer {
  id: string;
  productId: string;
  variantId?: string | null;
  title: string;
  description?: string;
  paymentMethod: OfferPaymentMethod;
  offerType: ProductOfferType;
  discountValue: number;
  cashbackValue: number;
  minimumOrderNpr: number;
  maximumDiscountNpr?: number | null;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  terms?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductCashbackOffer {
  amountNpr?: number;
  percentage?: number;
  provider: "eSewa" | "Khalti" | "Fonepay" | "GorkhaKart";
  conditions: string;
  isInstantDiscount?: boolean;
}

export type CashbackLifecycleStatus = "NONE" | "PENDING" | "VERIFIED" | "REJECTED" | "CREDITED";

export interface ReviewMediaRecord {
  id: string;
  reviewId?: string;
  url: string;
  altText: string;
  sortOrder: number;
  createdAt?: string;
}

export type ProductReviewStatus = "PENDING" | "APPROVED" | "REJECTED" | "HIDDEN";

export interface ProductReview {
  id: string;
  productId?: string;
  customerId?: string;
  orderId?: string;
  orderItemId?: string;
  authorName: string;
  verifiedPurchase: boolean;
  isVerifiedPurchase?: boolean;
  rating: number;
  title?: string;
  body?: string;
  comment: string;
  district?: string;
  status?: ProductReviewStatus;
  adminResponse?: string;
  reportCount?: number;
  media?: ReviewMediaRecord[];
  createdAt: string;
  updatedAt?: string;
}

export interface ProductRatingSummary {
  averageRating: number | null;
  reviewCount: number;
  verifiedReviewCount: number;
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface WarehouseRecord {
  id: string;
  code: string;
  name: string;
  district: string;
  province: string;
  address: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ProductEventType =
  | "product_view"
  | "variant_selected"
  | "offer_viewed"
  | "delivery_quote_requested"
  | "add_to_cart"
  | "wishlist_added"
  | "checkout_started"
  | "payment_started"
  | "order_created"
  | "order_delivered"
  | "review_submitted";

export interface Product {
  id: string;
  name: string;
  slug?: string;
  sku: string;
  category: string;
  categoryId?: string;
  subcategory?: string;
  brand: string;
  brandId?: string;
  basePrice: number;
  compareAtPrice?: number;
  taxCategory?: string;
  shortDescription?: string;
  description?: string;
  status?: "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED";
  images?: string[];
  productImages?: ProductImageRecord[];
  specs?: Record<string, any>;
  specifications?: ProductSpecificationRow[];
  isActive: boolean;
  deletedAt?: string | null;
  totalStock: number;
  sellerShop?: SellerShop;
  sellerId?: string;
  sellerName?: string;
  nepalTax?: NepalTaxInfo;
  madeInNepal?: boolean;
  createdAt?: string;
  updatedAt?: string;

  // Delivery & sensitivity metadata
  weightKg?: number;
  volumetricWeightGrams?: number;
  deliveryEligible?: boolean;
  fragile?: boolean;
  sensitive?: boolean;
  requiresInsurance?: boolean;
  hubToDoorRequired?: boolean;
  blockedRelatedIds?: string[];

  // Rich Product Extensions
  variants?: ProductVariant[];
  boxContents?: ProductBoxContentRow[];
  packageContents?: string[];
  compatibility?: string[];
  warranty?: string;
  warrantyDetails?: ProductWarrantyDetails;
  usageInstructions?: string;
  careInstructions?: string;
  returnPolicySummary?: string;
  offers?: ProductOffer[];
  cashbackOffer?: ProductCashbackOffer;
  reviews?: ProductReview[];
  ratingSummary?: ProductRatingSummary;
  rating?: number | null;
  reviewCount?: number;
  seoTitle?: string;
  seoDescription?: string;
}

// ============================================================
// Product Creation Schema
// ============================================================

export const CreateProductSchema = z.object({
  name: z
    .string()
    .min(3, "Product name must be at least 3 characters")
    .max(255, "Product name must be under 255 characters"),
  sku: z
    .string()
    .min(1, "SKU is required")
    .max(100)
    .regex(/^[A-Z0-9\-]+$/, "SKU must be uppercase alphanumeric with hyphens"),
  category: z.string().min(1, "Category is required"),
  brand: z.string().min(1, "Brand is required"),
  priceCents: z
    .number()
    .int("Price must be in cents (whole number)")
    .min(1, "Price must be at least 1 cent"),

  // Extracted filterable specs — all optional since they vary by category
  specVramGb: z.number().int().positive().nullable().optional(),
  specClockSpeedMhz: z.number().int().positive().nullable().optional(),
  specTdpWatts: z.number().int().positive().nullable().optional(),
  specBenchmarkScore: z.number().int().positive().nullable().optional(),
  specStorageGb: z.number().int().positive().nullable().optional(),
  specRamGb: z.number().int().positive().nullable().optional(),
  specScreenSizeInches: z.number().positive().nullable().optional(),
  specBatteryMah: z.number().int().positive().nullable().optional(),
  specWeightGrams: z.number().int().positive().nullable().optional(),

  // Extended specs — the JSONB long tail
  specsExtended: z.record(z.string(), z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.array(z.string()),
  ])).optional().default({}),

  // Spec verification metadata
  specVerified: z.boolean().default(false),
  specSource: z.enum(["manufacturer", "manual_entry", "scraped"]).default("manual_entry"),

  // Product metadata
  description: z.string().max(5000).optional(),
  imageUrls: z.array(z.string().url()).max(20).optional().default([]),
  volumetricWeightGrams: z.number().int().positive().nullable().optional(),
});

export type CreateProductInput = z.infer<typeof CreateProductSchema>;

// ============================================================
// Product Filter Schema (for catalog search)
// ============================================================

export const ProductFilterSchema = z.object({
  category: z.string().optional(),
  brand: z.string().optional(),
  minPriceCents: z.number().int().min(0).optional(),
  maxPriceCents: z.number().int().min(0).optional(),

  // Spec range filters
  minVramGb: z.number().int().optional(),
  maxVramGb: z.number().int().optional(),
  minClockSpeedMhz: z.number().int().optional(),
  maxClockSpeedMhz: z.number().int().optional(),
  minStorageGb: z.number().int().optional(),
  maxStorageGb: z.number().int().optional(),
  minRamGb: z.number().int().optional(),
  maxRamGb: z.number().int().optional(),
  minScreenSizeInches: z.number().optional(),
  maxScreenSizeInches: z.number().optional(),

  // Sorting
  sortBy: z.enum([
    "price",
    "benchmark_score",
    "created_at",
    "name",
  ]).optional().default("created_at"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),

  // Pagination
  page: z.number().int().min(1).optional().default(1),
  pageSize: z.number().int().min(1).max(100).optional().default(20),
});

export type ProductFilterInput = z.infer<typeof ProductFilterSchema>;
