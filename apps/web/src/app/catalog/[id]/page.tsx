import type { Metadata } from "next";
import Link from "next/link";
import { Product } from "@gorkhakart/shared";
import { ProductCard } from "@/components/ProductCard";
import { ProductDetailInteractive } from "@/components/ProductDetailInteractive";
import { getPublicProductBundle } from "@/lib/product-system/presenter";
import { serializeJsonLdSafe } from "@/lib/product-system/validation";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

async function resolveBundle(idOrSlug: string) {
  try {
    const bundle = getPublicProductBundle(idOrSlug, { includeInactive: false });
    if (bundle) return bundle;
  } catch {
    // Fallback to internal catalog API if needed
  }

  try {
    const port = process.env.PORT || "3000";
    const API_URL = process.env.NEXT_PUBLIC_API_URL || `http://localhost:${port}/api`;
    const res = await fetch(`${API_URL}/catalog/products/${encodeURIComponent(idOrSlug)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.data) {
        const product = json.data as Product;
        return {
          product,
          variants: product.variants || [],
          activeOffers: product.offers || [],
          ratingSummary: product.ratingSummary || {
            averageRating: product.rating ?? null,
            reviewCount: product.reviewCount ?? 0,
            verifiedReviewCount: product.reviewCount ?? 0,
            breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
          },
          reviews: product.reviews || [],
          reviewsTotal: product.reviewCount ?? (product.reviews?.length || 0),
          deliveryCare: (json.data as { deliveryCare?: any }).deliveryCare || {
            deliveryEligible: product.deliveryEligible !== false,
            fragile: Boolean(product.fragile),
            insured: Boolean(product.requiresInsurance),
            hubToDoorRequested: Boolean(product.hubToDoorRequired),
            careLevel: "STANDARD",
            summary: "Standard parcel care",
          },
          relatedProducts: ((json.data as { relatedProducts?: Product[] }).relatedProducts || []) as Product[],
        };
      }
    }
  } catch {
    // Fall through to not found state
  }

  return null;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const bundle = await resolveBundle(id);

  if (!bundle) {
    return {
      title: "Product Unavailable | GorkhaKart Nepal",
      description: "The requested product is unavailable, unpublished, or has moved on GorkhaKart Nepal.",
    };
  }

  const { product } = bundle;
  const rawTitle = product.seoTitle || `${product.name.slice(0, 52)} | GorkhaKart Nepal`;
  const rawDescription =
    product.seoDescription ||
    product.shortDescription ||
    product.description ||
    `Buy ${product.name} online in Nepal on GorkhaKart with transparent pricing and delivery calculation across 77 districts.`;

  const cleanTitle = rawTitle.slice(0, 70);
  const cleanDescription = rawDescription.slice(0, 160);
  const primaryImg =
    product.productImages?.[0]?.url || product.images?.[0] || "/product-placeholder.svg";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://gorkhakart.com";
  const canonicalSlug = product.slug || product.id;

  return {
    title: cleanTitle,
    description: cleanDescription,
    alternates: {
      canonical: `${siteUrl}/catalog/${encodeURIComponent(canonicalSlug)}`,
    },
    openGraph: {
      title: cleanTitle,
      description: cleanDescription,
      url: `${siteUrl}/catalog/${encodeURIComponent(canonicalSlug)}`,
      siteName: "GorkhaKart Nepal",
      images: [
        {
          url: primaryImg,
          alt: product.productImages?.[0]?.altText || product.name,
          width: 1200,
          height: 1200,
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: cleanTitle,
      description: cleanDescription,
      images: [primaryImg],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const bundle = await resolveBundle(id);

  if (!bundle) {
    return (
      <main className="container mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-text-primary">Product Unavailable</h1>
        <p className="text-sm text-text-secondary max-w-md mx-auto">
          The item you are looking for is currently draft, unpublished, archived, or does not exist in our catalog.
        </p>
        <Link
          href="/catalog"
          className="inline-block px-6 py-2.5 btn-primary-orange rounded-xl text-xs font-bold shadow-sm"
        >
          Browse Active Catalog
        </Link>
      </main>
    );
  }

  const { product, variants, ratingSummary, deliveryCare, relatedProducts } = bundle;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://gorkhakart.com";
  const mainImage =
    product.productImages?.[0]?.url || product.images?.[0] || "/product-placeholder.svg";
  const inStockOverall =
    variants.length > 0
      ? variants.some((v) => v.stock > 0)
      : (product.totalStock ?? 0) > 0;
  const canonicalUrl = `${siteUrl}/catalog/${encodeURIComponent(product.slug || product.id)}`;

  // Schema.org Product Structured Data (STRICTLY NO FAKE RATINGS)
  const productSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image:
      product.images && product.images.length > 0 ? product.images : [mainImage],
    description: product.shortDescription || product.description || product.name,
    sku: variants[0]?.sku || product.sku || product.id,
    mpn: product.id,
    brand: {
      "@type": "Brand",
      name: product.brand || "GorkhaKart",
    },
    offers:
      variants.length > 1
        ? variants.map((v) => ({
          "@type": "Offer",
          url: canonicalUrl,
          sku: v.sku,
          name: v.name,
          priceCurrency: "NPR",
          price: v.price ?? product.basePrice,
          itemCondition: "https://schema.org/NewCondition",
          availability:
            product.isActive && v.stock > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          seller: {
            "@type": "Organization",
            name: product.sellerName || "GorkhaKart Nepal Verified Merchant",
          },
        }))
        : {
          "@type": "Offer",
          url: canonicalUrl,
          sku: variants[0]?.sku || product.sku,
          priceCurrency: "NPR",
          price: variants[0]?.price ?? product.basePrice,
          itemCondition: "https://schema.org/NewCondition",
          availability:
            product.isActive && inStockOverall
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          seller: {
            "@type": "Organization",
            name: product.sellerName || "GorkhaKart Nepal Verified Merchant",
          },
        },
  };

  if (
    ratingSummary.reviewCount > 0 &&
    ratingSummary.averageRating !== null &&
    ratingSummary.averageRating > 0
  ) {
    productSchema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: ratingSummary.averageRating,
      reviewCount: ratingSummary.reviewCount,
    };
  }

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Catalog",
        item: `${siteUrl}/catalog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: product.category,
        item: `${siteUrl}/catalog?category=${encodeURIComponent(
          product.category.toLowerCase()
        )}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: product.name,
        item: canonicalUrl,
      },
    ],
  };

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLdSafe(breadcrumbSchema) }}
      />

      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-text-secondary"
      >
        <Link href="/" className="hover:text-text-info transition-colors">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/catalog" className="hover:text-text-info transition-colors">
          Catalog
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/catalog?category=${encodeURIComponent(product.category.toLowerCase())}`}
          className="hover:text-text-info transition-colors"
        >
          {product.category}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-text-primary font-medium truncate max-w-xs" aria-current="page">
          {product.name}
        </span>
      </nav>

      <ProductDetailInteractive
        product={product}
        deliveryCare={deliveryCare}
        siteUrl={siteUrl}
      />

      {relatedProducts.length > 0 && (
        <section
          aria-labelledby="related-products-heading"
          className="pt-10 border-t border-border-default space-y-4"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2
                id="related-products-heading"
                className="text-xl font-extrabold text-text-primary"
              >
                You May Also Like
              </h2>
              <p className="text-xs text-text-secondary">
                Similar active in-stock products from GorkhaKart
              </p>
            </div>
            <Link
              href={`/catalog?category=${encodeURIComponent(product.category.toLowerCase())}`}
              className="text-xs font-bold text-text-info hover:underline transition-colors"
            >
              View More →
            </Link>
          </div>

          <div className="product-card-grid grid gap-4">
            {relatedProducts.map((relProduct) => (
              <ProductCard key={relProduct.id} product={relProduct} />
            ))}
          </div>
        </section>
      )}

      <footer className="pt-12 pb-6 border-t border-border-default text-xs text-text-secondary flex flex-wrap items-center justify-between gap-4">
        <div>
          <p>© {new Date().getFullYear()} GorkhaKart Nepal. All rights reserved.</p>
          <p className="text-[11px] text-text-muted">
            Regulated under Government of Nepal Electronic Commerce Act &amp; VAT Act 2052.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
          <Link href="/privacy" className="hover:text-text-primary">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-text-primary">
            Terms of Service
          </Link>
          <Link href="/refunds" className="hover:text-text-primary">
            Refund &amp; Replacement
          </Link>
          <Link href="/cookies" className="hover:text-text-primary">
            Cookie Preferences
          </Link>
          <Link href="/help" className="hover:text-text-primary">
            Help &amp; Support
          </Link>
        </div>
      </footer>
    </div>
  );
}
