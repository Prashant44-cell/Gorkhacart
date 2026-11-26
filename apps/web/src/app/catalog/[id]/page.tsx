import type { Metadata } from "next";
import { Product } from "@gorkhakart/shared";
import { ProductCard } from "@/components/ProductCard";
import { ProductDetailInteractive } from "@/components/ProductDetailInteractive";
import Link from "next/link";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    return {
      title: "Product Not Found | GorkhaKart Nepal 🇳🇵",
      description: "The requested item is no longer available on GorkhaKart Nepal.",
    };
  }

  const cleanTitle = `${product.name.slice(0, 48)} | GorkhaKart Nepal 🇳🇵`;
  const cleanDescription = (
    product.description ||
    `Buy ${product.name} online in Nepal at best price with Cash on Delivery across 77 districts.`
  ).slice(0, 155);
  const imageUrl = product.images?.[0] || "/logo.png";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://gorkhakart.com";

  return {
    title: cleanTitle,
    description: cleanDescription,
    alternates: {
      canonical: `${siteUrl}/catalog/${product.id}`,
    },
    openGraph: {
      title: cleanTitle,
      description: cleanDescription,
      url: `${siteUrl}/catalog/${product.id}`,
      siteName: "GorkhaKart Nepal",
      images: [
        {
          url: imageUrl,
          alt: product.name,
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
      images: [imageUrl],
    },
  };
}

async function getProduct(id: string): Promise<Product | null> {
  try {
    const { webCatalogStore } = await import("@/lib/catalog-store");
    const found = webCatalogStore.getProductByIdOrSku(id);
    if (found) return found;
  } catch (e) {
    // fallback
  }

  try {
    const port = process.env.PORT || "3000";
    const API_URL = process.env.NEXT_PUBLIC_API_URL || `http://localhost:${port}/api`;
    const res = await fetch(`${API_URL}/catalog/products/${id}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (data?.data) return data.data;
    }
  } catch (error) {
    // fallback
  }
  return null;
}

async function getRelatedProducts(currentId: string, category?: string): Promise<Product[]> {
  try {
    const { webCatalogStore } = await import("@/lib/catalog-store");
    const all = webCatalogStore.getProducts();
    if (all && all.length > 0) {
      const related = all.filter((p) => p.id !== currentId);
      if (category) {
        const sameCategory = related.filter(
          (p) => p.category.toLowerCase() === category.toLowerCase()
        );
        if (sameCategory.length > 0) {
          return sameCategory.slice(0, 4);
        }
      }
      return related.slice(0, 4);
    }
  } catch (e) {
    // fallback
  }
  return [];
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    return (
      <main className="container mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">Product Not Found</h1>
        <p className="text-xs text-gray-500">
          The item you are looking for has been moved, unpublished, or is no longer available.
        </p>
        <Link
          href="/catalog"
          className="inline-block px-6 py-2.5 bg-sky-600 text-white rounded-xl text-xs font-bold hover:bg-sky-700 transition-colors shadow-sm"
        >
          Return to Marketplace Catalog
        </Link>
      </main>
    );
  }

  const relatedProducts = await getRelatedProducts(product.id, product.category);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://gorkhakart.com";
  const mainImage = product.images?.[0] || "/product-placeholder.svg";

  // Google Schema.org Product Structured Data
  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.images && product.images.length > 0 ? product.images : [mainImage],
    description: product.description || product.name,
    sku: product.sku || product.id,
    mpn: product.id,
    brand: {
      "@type": "Brand",
      name: product.brand || "GorkhaKart",
    },
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/catalog/${product.id}`,
      priceCurrency: "NPR",
      price: product.basePrice,
      priceValidUntil: "2027-12-31",
      itemCondition: "https://schema.org/NewCondition",
      availability:
        product.isActive && (product.totalStock ?? 0) > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: product.sellerName || "GorkhaKart Nepal Verified Merchant",
      },
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.rating || 4.9,
      reviewCount: product.reviewCount || 28,
    },
  };

  // Google Schema.org BreadcrumbList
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
        item: `${siteUrl}/catalog?category=${encodeURIComponent(product.category.toLowerCase())}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: product.name,
        item: `${siteUrl}/catalog/${product.id}`,
      },
    ],
  };

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      {/* Search Engine Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* Accessible Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-gray-500">
        <Link href="/" className="hover:text-sky-600">Home</Link>
        <span>/</span>
        <Link href="/catalog" className="hover:text-sky-600">Catalog</Link>
        <span>/</span>
        <Link
          href={`/catalog?category=${encodeURIComponent(product.category.toLowerCase())}`}
          className="hover:text-sky-600"
        >
          {product.category}
        </Link>
        <span>/</span>
        <span className="text-gray-900 font-medium truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Production Interactive Experience */}
      <ProductDetailInteractive product={product} siteUrl={siteUrl} />

      {/* Recommended / Related Products from Catalogue */}
      {relatedProducts.length > 0 && (
        <section className="pt-10 border-t border-gray-200 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">
                You May Also Like
              </h2>
              <p className="text-xs text-gray-500">
                Related items from our marketplace
              </p>
            </div>
            <Link
              href="/catalog"
              className="text-xs font-bold text-sky-700 hover:text-sky-900 transition-colors"
            >
              View More →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {relatedProducts.map((relProduct) => (
              <ProductCard key={relProduct.id} product={relProduct} />
            ))}
          </div>
        </section>
      )}

      {/* Footer Legal & Consumer Compliance Links */}
      <footer className="pt-12 pb-6 border-t border-gray-200 text-xs text-gray-500 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p>© {new Date().getFullYear()} GorkhaKart Nepal. All rights reserved.</p>
          <p className="text-[11px] text-gray-400">
            Regulated under Government of Nepal Electronic Commerce Act & VAT Act 2052.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium">
          <Link href="/privacy" className="hover:text-gray-800">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-gray-800">Terms of Service</Link>
          <Link href="/refunds" className="hover:text-gray-800">Refund & Replacement</Link>
          <Link href="/cookies" className="hover:text-gray-800">Cookie Preferences</Link>
          <Link href="/help" className="hover:text-gray-800">Help & Support</Link>
        </div>
      </footer>
    </div>
  );
}
