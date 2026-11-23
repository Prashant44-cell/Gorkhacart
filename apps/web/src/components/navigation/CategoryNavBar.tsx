"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { 
  Menu, 
  ChevronRight, 
  ChevronDown, 
  Zap, 
  Sparkles, 
  Package,
  ArrowRight
} from "lucide-react";

interface ActiveCategory {
  name: string;
  slug: string;
  count: number;
  subcategories: string[];
}

export function CategoryNavBar() {
  const [isMegaMenuOpen, setIsMegaMenuOpen] = useState(false);
  const [categories, setCategories] = useState<ActiveCategory[]>([]);
  const [activeCategory, setActiveCategory] = useState<ActiveCategory | null>(null);
  const [loading, setLoading] = useState(true);
  const megaMenuRef = useRef<HTMLDivElement>(null);

  // Fetch active categories (populated dynamically based on added products)
  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await fetch("/api/catalog/categories");
        if (res.ok) {
          const json = await res.json();
          if (json?.data && Array.isArray(json.data)) {
            setCategories(json.data);
            if (json.data.length > 0) {
              setActiveCategory(json.data[0]);
            }
          }
        }
      } catch (err) {
        // fallback
      } finally {
        setLoading(false);
      }
    }
    loadCategories();
  }, []);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (megaMenuRef.current && !megaMenuRef.current.contains(event.target as Node)) {
        setIsMegaMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="w-full bg-[#F5FAFF] border-b border-[#D6EBFF] shadow-2xs relative z-30 hidden lg:block">
      <div className="container mx-auto px-4 h-10 flex items-center justify-between text-xs font-medium">
        {/* Left: Dynamic Categories Menu */}
        <div 
          className="relative h-full flex items-center" 
          ref={megaMenuRef}
          onMouseLeave={() => setIsMegaMenuOpen(false)}
        >
          <button
            onMouseEnter={() => setIsMegaMenuOpen(true)}
            onClick={() => setIsMegaMenuOpen((prev) => !prev)}
            className={`h-full px-4 flex items-center gap-2 font-bold transition-colors select-none ${
              isMegaMenuOpen
                ? "bg-[#2997E8] text-white"
                : "bg-white hover:bg-sky-50 text-[#263746] border border-[#D6EBFF]"
            }`}
            aria-expanded={isMegaMenuOpen}
            aria-haspopup="true"
          >
            <Menu size={16} />
            <span className="uppercase tracking-wider">All Categories</span>
            {categories.length > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-sky-100 text-sky-800">
                {categories.length}
              </span>
            )}
            <ChevronDown size={14} className={`transition-transform duration-200 ${isMegaMenuOpen ? "rotate-180" : ""}`} />
          </button>

          {/* Dynamic Dropdown Container */}
          {isMegaMenuOpen && (
            <div 
              className="absolute left-0 top-full w-[720px] bg-white rounded-b-2xl shadow-2xl border border-[#D6EBFF] flex overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-200"
            >
              {categories.length === 0 ? (
                <div className="p-8 text-center w-full space-y-2">
                  <Package className="mx-auto text-gray-300" size={32} />
                  <p className="text-xs font-semibold text-gray-600">
                    Categories will be displayed here as products are added to the marketplace.
                  </p>
                  <Link
                    href="/catalog"
                    onClick={() => setIsMegaMenuOpen(false)}
                    className="text-xs text-sky-600 font-bold hover:underline inline-block pt-1"
                  >
                    Browse All Products →
                  </Link>
                </div>
              ) : (
                <>
                  {/* Left Column: Available Categories */}
                  <div className="w-64 bg-gray-50 border-r border-gray-200 py-2 shrink-0 max-h-[400px] overflow-y-auto">
                    {categories.map((cat) => {
                      const isActive = activeCategory?.slug === cat.slug;
                      return (
                        <div
                          key={cat.slug}
                          onMouseEnter={() => setActiveCategory(cat)}
                          className={`px-3 py-2.5 flex items-center justify-between cursor-pointer transition-all ${
                            isActive
                              ? "bg-white text-sky-600 font-bold shadow-xs border-l-4 border-l-sky-500"
                              : "text-gray-700 hover:bg-white/80 hover:text-sky-600"
                          }`}
                        >
                          <Link
                            href={`/catalog?category=${cat.slug}`}
                            onClick={() => setIsMegaMenuOpen(false)}
                            className="flex items-center gap-2 flex-1"
                          >
                            <Sparkles size={14} className={isActive ? "text-sky-600" : "text-gray-400"} />
                            <span className="text-xs truncate">{cat.name}</span>
                            <span className="text-[10px] text-gray-400">({cat.count})</span>
                          </Link>
                          <ChevronRight size={14} className={isActive ? "text-sky-600" : "text-gray-300"} />
                        </div>
                      );
                    })}
                  </div>

                  {/* Right Pane: Subcategories and Quick Link */}
                  <div className="flex-1 p-6 bg-white overflow-y-auto max-h-[400px]">
                    {activeCategory && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                          <div>
                            <h3 className="text-sm font-extrabold text-gray-900">{activeCategory.name}</h3>
                            <span className="text-xs text-gray-400">{activeCategory.count} available {activeCategory.count === 1 ? 'item' : 'items'}</span>
                          </div>
                          <Link
                            href={`/catalog?category=${activeCategory.slug}`}
                            onClick={() => setIsMegaMenuOpen(false)}
                            className="text-xs font-bold text-sky-600 hover:underline flex items-center gap-1"
                          >
                            View All <ArrowRight size={13} />
                          </Link>
                        </div>

                        {activeCategory.subcategories.length > 0 ? (
                          <div className="grid grid-cols-2 gap-3">
                            {activeCategory.subcategories.map((sub, idx) => (
                              <Link
                                key={idx}
                                href={`/catalog?category=${activeCategory.slug}&sub=${encodeURIComponent(sub)}`}
                                onClick={() => setIsMegaMenuOpen(false)}
                                className="p-2.5 rounded-lg border border-gray-100 hover:border-sky-300 hover:bg-sky-50/50 text-xs text-gray-700 hover:text-sky-700 transition-colors block"
                              >
                                {sub}
                              </Link>
                            ))}
                          </div>
                        ) : (
                          <div className="py-6 text-center text-xs text-gray-500">
                            <p>Explore all genuine items listed under {activeCategory.name}.</p>
                            <Link
                              href={`/catalog?category=${activeCategory.slug}`}
                              onClick={() => setIsMegaMenuOpen(false)}
                              className="mt-3 inline-block px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-lg font-bold text-xs transition-colors"
                            >
                              Browse {activeCategory.name}
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Center: Dynamic Category Navigation based on added products */}
        <nav className="flex items-center gap-5 overflow-x-auto py-1">
          <Link
            href="/deals"
            className="flex items-center gap-1 text-[#F85606] font-bold hover:text-[#e04e05] transition-colors shrink-0"
          >
            <Zap size={14} className="fill-current text-[#F85606]" />
            <span>Flash Deals</span>
          </Link>

          <Link
            href="/catalog?tag=made-in-nepal"
            className="flex items-center gap-1 font-bold text-emerald-700 hover:text-emerald-800 transition-colors shrink-0"
          >
            <span>🇳🇵 Made in Nepal</span>
          </Link>

          {/* Dynamic Category Links from added products */}
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/catalog?category=${cat.slug}`}
              className="text-[#596777] hover:text-[#2997E8] font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {cat.name}
            </Link>
          ))}

          <Link
            href="/catalog"
            className="text-gray-500 hover:text-[#2997E8] font-medium transition-colors shrink-0"
          >
            Browse All
          </Link>
        </nav>

        {/* Right: Quick Delivery Note */}
        <div className="hidden xl:flex items-center gap-1.5 text-gray-500 text-[11px]">
          <span>🇳🇵 Delivering Across All 77 Districts</span>
        </div>
      </div>
    </div>
  );
}
