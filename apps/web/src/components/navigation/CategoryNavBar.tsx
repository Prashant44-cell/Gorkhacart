"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Menu,
  ChevronRight,
  ChevronDown,
  Zap,
  Sparkles,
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
      } catch {
        // fallback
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
    <div className="w-full bg-surface-category border-b border-border-default shadow-2xs relative z-30 hidden lg:block">
      <div className="container mx-auto px-4 h-10 flex items-center justify-between text-xs font-medium">
        {/* Left: Dynamic Categories Menu (shown only once added products define categories) */}
        {categories.length > 0 && (
          <div
            className="relative h-full flex items-center"
            ref={megaMenuRef}
            onMouseLeave={() => setIsMegaMenuOpen(false)}
          >
            <button
              onMouseEnter={() => setIsMegaMenuOpen(true)}
              onClick={() => setIsMegaMenuOpen((prev) => !prev)}
              className={`h-full px-4 flex items-center gap-2 font-medium transition-colors select-none ${
                isMegaMenuOpen
                  ? "bg-accent-info text-text-inverse"
                  : "bg-surface-primary hover:bg-surface-info-soft text-text-primary border border-border-default"
              }`}
              aria-expanded={isMegaMenuOpen}
              aria-haspopup="true"
            >
              <Menu size={16} />
              <span className="uppercase tracking-wider">Categories</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-surface-info-soft text-text-info border border-border-default">
                {categories.length}
              </span>
              <ChevronDown size={14} className={`transition-transform duration-200 ${isMegaMenuOpen ? "rotate-180" : ""}`} />
            </button>

            {/* Dynamic Dropdown Container */}
            {isMegaMenuOpen && (
              <div
                className="absolute left-0 top-full w-[720px] bg-surface-elevated rounded-b-2xl shadow-xl border border-border-default flex overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-200"
              >
                {/* Left Column: Available Categories */}
                <div className="w-64 bg-surface-secondary border-r border-border-default py-2 shrink-0 max-h-[400px] overflow-y-auto">
                  {categories.map((cat) => {
                    const isActive = activeCategory?.slug === cat.slug;
                    return (
                      <div
                        key={cat.slug}
                        onMouseEnter={() => setActiveCategory(cat)}
                        className={`px-3 py-2.5 flex items-center justify-between cursor-pointer transition-all ${
                          isActive
                            ? "bg-surface-primary text-text-info font-semibold shadow-2xs border-l-4 border-l-accent-info"
                            : "text-text-secondary hover:bg-surface-elevated hover:text-text-info"
                        }`}
                      >
                        <Link
                          href={`/catalog?category=${cat.slug}`}
                          onClick={() => setIsMegaMenuOpen(false)}
                          className="flex items-center gap-2 flex-1"
                        >
                          <Sparkles size={14} className={isActive ? "text-text-info" : "text-text-muted"} />
                          <span className="text-xs truncate">{cat.name}</span>
                          <span className="text-[11px] text-text-muted">({cat.count})</span>
                        </Link>
                        <ChevronRight size={14} className={isActive ? "text-text-info" : "text-text-muted"} />
                      </div>
                    );
                  })}
                </div>

                {/* Right Pane: Subcategories and Quick Link */}
                <div className="flex-1 p-6 bg-surface-elevated overflow-y-auto max-h-[400px]">
                  {activeCategory && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                        <div>
                          <h3 className="text-sm font-semibold text-text-primary">{activeCategory.name}</h3>
                          <span className="text-xs text-text-muted">
                            {activeCategory.count} available {activeCategory.count === 1 ? "item" : "items"}
                          </span>
                        </div>
                        <Link
                          href={`/catalog?category=${activeCategory.slug}`}
                          onClick={() => setIsMegaMenuOpen(false)}
                          className="text-xs font-medium text-text-info hover:underline flex items-center gap-1"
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
                              className="p-2.5 rounded-lg border border-border-subtle hover:border-accent-info hover:bg-surface-info-soft text-xs text-text-primary hover:text-text-info transition-colors block"
                            >
                              {sub}
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <div className="py-6 text-center text-xs text-text-secondary">
                          <p>Explore all genuine items listed under {activeCategory.name}.</p>
                          <Link
                            href={`/catalog?category=${activeCategory.slug}`}
                            onClick={() => setIsMegaMenuOpen(false)}
                            className="mt-3 inline-block px-4 py-2 bg-accent-info hover:opacity-90 text-text-inverse rounded-lg font-medium text-xs transition-colors"
                          >
                            Browse {activeCategory.name}
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Center: Quick Links & Dynamic Category Links from added products */}
        <nav className="flex items-center gap-5 overflow-x-auto py-1">
          <Link
            href="/deals"
            className="flex items-center gap-1 text-text-accent font-medium hover:underline transition-colors shrink-0"
          >
            <Zap size={14} className="fill-current text-text-accent" aria-hidden="true" />
            <span>Flash Deals</span>
          </Link>

          <Link
            href="/catalog?tag=made-in-nepal"
            className="flex items-center gap-1 font-medium text-text-success hover:underline transition-colors shrink-0"
          >
            <span>🇳🇵 Made in Nepal</span>
          </Link>

          {/* Dynamic Category Links from added products */}
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/catalog?category=${cat.slug}`}
              className="text-text-secondary hover:text-text-info font-normal transition-colors whitespace-nowrap shrink-0"
            >
              {cat.name}
            </Link>
          ))}

          <Link
            href="/catalog"
            className="text-text-secondary hover:text-text-info font-normal transition-colors shrink-0"
          >
            Browse All
          </Link>
        </nav>

        {/* Right: Quick Delivery Note */}
        <div className="hidden xl:flex items-center gap-1.5 text-text-secondary text-[11px]">
          <span>🇳🇵 Delivering Across All 77 Districts</span>
        </div>
      </div>
    </div>
  );
}
