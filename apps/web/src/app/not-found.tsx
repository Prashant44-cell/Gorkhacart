import Link from "next/link";
import { Search, Home, ShoppingBag, HelpCircle, ArrowRight, PackageSearch } from "lucide-react";
import { ClientBackAction } from "@/components/navigation/ClientBackAction";

export const metadata = {
  title: "404 Page Not Found | Gorkhacart Nepal 🇳🇵",
  description: "The page you are looking for does not exist or has been moved. Discover top deals and products on Gorkhacart Nepal.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFound() {
  return (
    <div className="container mx-auto px-4 py-16 max-w-3xl text-center space-y-8">
      {/* 404 Visual Icon */}
      <div className="mx-auto w-24 h-24 rounded-3xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 shadow-sm">
        <PackageSearch size={48} />
      </div>

      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
          <span>Error 404</span>
          <span>•</span>
          <span>Page Not Found</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-gray-900 tracking-tight">
          We Couldn&apos;t Find That Page
        </h1>
        <p className="text-sm sm:text-base text-gray-600 max-w-lg mx-auto leading-relaxed">
          The link you clicked may be broken, or the product may have been relocated. Use the search bar below or explore popular shopping categories across Nepal.
        </p>
      </div>

      {/* Primary Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <ClientBackAction />
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold shadow-sm transition-all active:scale-[0.98] min-h-[44px]"
        >
          <Home size={16} />
          <span>Return to Storefront Home</span>
        </Link>
      </div>

      {/* Quick Search Form */}
      <form
        action="/catalog"
        method="GET"
        className="max-w-md mx-auto relative flex items-center"
      >
        <Search className="absolute left-4 text-gray-400" size={18} />
        <input
          name="q"
          type="text"
          placeholder="Search gadgets, clothing, Made in Nepal..."
          className="w-full pl-11 pr-24 py-3 rounded-2xl border border-gray-300 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none shadow-2xs"
        />
        <button
          type="submit"
          className="absolute right-1.5 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-colors"
        >
          Search
        </button>
      </form>

      {/* Suggested Helpful Links */}
      <div className="pt-6 border-t border-gray-100 space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">
          Popular Shopping Destinations
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link
            href="/"
            className="p-4 rounded-2xl bg-white border border-gray-200 hover:border-sky-300 shadow-2xs text-left group transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-gray-900 group-hover:text-sky-600">
                Storefront Home
              </span>
              <Home size={16} className="text-gray-400 group-hover:text-sky-600" />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Top featured items and verified products in Nepal
            </p>
          </Link>

          <Link
            href="/catalog"
            className="p-4 rounded-2xl bg-white border border-gray-200 hover:border-sky-300 shadow-2xs text-left group transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-gray-900 group-hover:text-sky-600">
                Explore Catalog
              </span>
              <ShoppingBag size={16} className="text-gray-400 group-hover:text-sky-600" />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Browse by electronics, fashion, and categories
            </p>
          </Link>

          <Link
            href="/deals"
            className="p-4 rounded-2xl bg-white border border-gray-200 hover:border-sky-300 shadow-2xs text-left group transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-gray-900 group-hover:text-sky-600">
                Flash Deals ⚡
              </span>
              <ArrowRight size={16} className="text-gray-400 group-hover:text-sky-600" />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Limited-time discounts up to 50% off
            </p>
          </Link>
        </div>
      </div>

      {/* Support link */}
      <p className="text-xs text-gray-500 pt-4">
        Need assistance? Visit our{" "}
        <Link href="/help" className="text-sky-600 font-semibold underline hover:text-sky-800">
          Customer Help Center
        </Link>{" "}
        or track an active parcel at{" "}
        <Link href="/track-order" className="text-sky-600 font-semibold underline hover:text-sky-800">
          Track Order
        </Link>.
      </p>
    </div>
  );
}
