"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { 
  Search, 
  ShoppingCart, 
  User, 
  Menu, 
  X, 
  ChevronDown, 
  Package, 
  Heart, 
  Star, 
  RotateCcw, 
  LogOut, 
  SlidersHorizontal,
  ArrowRight,
  TrendingUp
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useCartStore, calculateCartTotals } from "@/store/cart-store";
import { useLanguageStore } from "@/store/language-store";
import { useCommandPaletteStore } from "@/store/command-palette-store";

const TRENDING_SEARCHES = [
  "Air Fryer",
  "Redmi Note 13",
  "Wireless Earbuds",
  "Trekking Backpack",
  "Winter Down Jacket",
  "Pure Nepali Ghee",
  "Smart Watch",
  "Mechanical Keyboard"
];

interface MainHeaderProps {
  onMobileMenuToggle: () => void;
}

export function MainHeader({ onMobileMenuToggle }: MainHeaderProps) {
  const router = useRouter();
  const { user, logout, toggleAuthPortal } = useAuthStore();
  const { items, isRestoring, hasHydrated, toggleDrawer } = useCartStore();
  const { t } = useLanguageStore();
  const { open: openCommandPalette } = useCommandPaletteStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isCartHovered, setIsCartHovered] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [cartBouncing, setCartBouncing] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const { subtotal: totalPrice, totalQuantity: totalItems } = useMemo(() => calculateCartTotals(items), [items]);
  const prevItemsRef = useRef(totalItems);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && totalItems > prevItemsRef.current) {
      setCartBouncing(true);
      const timer = setTimeout(() => setCartBouncing(false), 380);
      return () => clearTimeout(timer);
    }
    prevItemsRef.current = totalItems;
  }, [totalItems, mounted]);

  // Outside click listeners
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setIsAccountOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearchFocused(false);
    router.push(`/catalog?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleSelectSuggestion = (text: string) => {
    setSearchQuery(text);
    setIsSearchFocused(false);
    router.push(`/catalog?q=${encodeURIComponent(text)}`);
  };

  const [activeCategories, setActiveCategories] = useState<Array<{ name: string; slug: string }>>([]);

  useEffect(() => {
    async function loadCats() {
      try {
        const res = await fetch("/api/catalog/categories");
        if (res.ok) {
          const json = await res.json();
          if (json?.data && Array.isArray(json.data)) {
            setActiveCategories(json.data);
          }
        }
      } catch (e) {}
    }
    loadCats();
  }, []);

  // Filter category matches from active categories only
  const matchingCategories = searchQuery.trim()
    ? activeCategories.filter((c) =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 3)
    : [];

  return (
    <header className="sticky top-0 z-40 w-full bg-[#EAF5FF] border-b border-[#D6EBFF] shadow-xs">
      <div className="container mx-auto px-4 h-[75px] md:h-[82px] flex items-center justify-between gap-4">
        {/* Mobile Hamburger Menu Toggle */}
        <button
          onClick={onMobileMenuToggle}
          className="lg:hidden p-2 rounded-lg text-gray-700 hover:bg-white/80 transition-colors"
          aria-label="Open Navigation Menu"
        >
          <Menu size={24} />
        </button>

        {/* Brand Logo & Made in Nepal Identity */}
        <Link href="/" className="flex items-center gap-3 shrink-0 group">
          <div className="relative w-10 h-10 md:w-11 md:h-11 flex items-center justify-center">
            <Image
              src="/icon.png"
              alt="Gorkhacart Nepal Online Shopping Logo"
              width={44}
              height={44}
              className="w-full h-full object-contain drop-shadow-[0_2px_8px_rgba(41,151,232,0.25)] group-hover:scale-105 transition-transform duration-200"
              priority
            />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-outfit font-extrabold text-2xl md:text-[26px] tracking-tight text-[#263746] leading-none">
                Gorkha<span className="text-[#F85606]">cart</span>
              </span>
            </div>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="text-[10px] font-bold text-sky-800 tracking-wider uppercase bg-white/90 px-1.5 py-0.2 rounded border border-[#D6EBFF] flex items-center gap-1 shadow-2xs">
                <span>🇳🇵</span> Made in Nepal
              </span>
            </div>
          </div>
        </Link>

        {/* Center Prominent Product Search Bar */}
        <div 
          className="relative flex-1 max-w-2xl hidden md:block" 
          ref={searchContainerRef}
        >
          <form 
            onSubmit={handleSearchSubmit}
            className="flex items-center rounded-lg overflow-hidden border-2 border-[#D6EBFF] focus-within:border-[#2997E8] bg-white shadow-xs focus-within:shadow-md transition-all duration-200"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              placeholder={t("search.placeholder")}
              className="w-full py-2.5 px-4 text-sm text-[#263746] bg-transparent placeholder-[#71869A] focus:outline-none"
              aria-label="Search products, brands and more"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors mr-1"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
            {/* Desktop Command Palette Shortcut Trigger */}
            <button
              type="button"
              onClick={openCommandPalette}
              className="hidden lg:inline-flex items-center gap-1 px-2 py-1 mr-2 text-[10px] font-bold text-gray-500 bg-gray-100 hover:bg-gray-200 hover:text-gray-900 rounded-md transition-colors border border-gray-200 shrink-0 shadow-2xs"
              title="Global Command Palette (Cmd+K / Ctrl+K)"
              aria-label="Open command palette"
            >
              <span>⌘K</span>
            </button>
            <button
              type="submit"
              className="bg-[#F85606] hover:bg-[#e04e05] active:scale-[0.98] text-white px-6 py-2.5 h-full flex items-center justify-center font-bold transition-all shadow-xs"
              aria-label="Submit Search"
            >
              <Search size={19} />
            </button>
          </form>

          {/* Autocomplete Suggestions Dropdown */}
          {isSearchFocused && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-150">
              {/* Category Matches */}
              {matchingCategories.length > 0 && (
                <div className="p-3 border-b border-gray-100 bg-gray-50/70">
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                    Matching Categories
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {matchingCategories.map((cat) => (
                      <button
                        key={cat.slug}
                        onClick={() => handleSelectSuggestion(cat.name)}
                        className="text-xs px-2.5 py-1 rounded-md bg-white border border-gray-200 text-gray-700 hover:border-sky-500 hover:text-sky-600 transition-colors"
                      >
                        in <span className="font-semibold">{cat.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Trending Searches in Nepal */}
              <div className="p-3">
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <TrendingUp size={13} className="text-sky-600" />
                  Trending in Nepal
                </p>
                <div className="space-y-1">
                  {TRENDING_SEARCHES.map((item) => (
                    <button
                      key={item}
                      onClick={() => handleSelectSuggestion(item)}
                      className="w-full text-left px-3 py-2 text-xs font-medium text-gray-700 hover:bg-sky-50 hover:text-sky-600 rounded-md transition-colors flex items-center justify-between group"
                    >
                      <span className="flex items-center gap-2">
                        <Search size={13} className="text-gray-400 group-hover:text-sky-600" />
                        {item}
                      </span>
                      <ArrowRight size={12} className="text-gray-300 group-hover:text-sky-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Section: Customer Account & Shopping Cart */}
        <div className="flex items-center gap-3 sm:gap-5 shrink-0">
          {/* Quick Add Item button for sellers */}
          

          {/* Customer Account Button & Dropdown */}
          <div className="relative" ref={accountRef}>
            <button
              onClick={() => {
                if (!user) {
                  toggleAuthPortal(true);
                } else {
                  setIsAccountOpen((prev) => !prev);
                }
              }}
              onMouseEnter={() => {
                if (mounted && user) setIsAccountOpen(true);
              }}
              className="flex items-center gap-2 p-1.5 rounded-lg text-gray-700 hover:text-sky-600 hover:bg-sky-50/60 transition-colors group"
              aria-expanded={isAccountOpen}
              aria-haspopup="true"
            >
              <div className="w-9 h-9 rounded-full bg-gray-100 group-hover:bg-sky-100 text-gray-600 group-hover:text-sky-600 flex items-center justify-center transition-colors">
                <User size={19} />
              </div>
              <div className="text-left hidden xl:block">
                <p className="text-[11px] text-gray-500 font-medium leading-tight">
                  {mounted && user ? "Welcome back" : "Hello, Sign In"}
                </p>
                <p className="text-xs font-bold text-gray-800 leading-tight group-hover:text-sky-600">
                  {mounted && user ? user.name : "My Account"}
                </p>
              </div>
              {mounted && user && <ChevronDown size={14} className="text-gray-400 hidden xl:block" />}
            </button>

            {/* Authenticated Customer Dropdown */}
            {mounted && user && isAccountOpen && (
              <div 
                onMouseLeave={() => setIsAccountOpen(false)}
                className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
              >
                <div className="px-4 py-2.5 border-b border-gray-100 bg-gray-50/70">
                  <p className="text-xs text-gray-500">Signed in as</p>
                  <p className="text-sm font-bold text-gray-900 truncate">{user.email}</p>
                </div>
                <div className="py-1">
                  <Link
                    href="/profile"
                    onClick={() => setIsAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-sky-50 hover:text-sky-600 transition-colors"
                  >
                    <User size={15} className="text-gray-400" />
                    <span>{t("account.myAccount")}</span>
                  </Link>
                  <Link
                    href="/profile#orders"
                    onClick={() => setIsAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-sky-50 hover:text-sky-600 transition-colors"
                  >
                    <Package size={15} className="text-gray-400" />
                    <span>{t("account.orders")}</span>
                  </Link>
                  <Link
                    href="/profile#wishlist"
                    onClick={() => setIsAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-sky-50 hover:text-sky-600 transition-colors"
                  >
                    <Heart size={15} className="text-gray-400" />
                    <span>{t("account.wishlist")}</span>
                  </Link>
                  <Link
                    href="/profile#reviews"
                    onClick={() => setIsAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-sky-50 hover:text-sky-600 transition-colors"
                  >
                    <Star size={15} className="text-gray-400" />
                    <span>{t("account.reviews")}</span>
                  </Link>
                  <Link
                    href="/profile#returns"
                    onClick={() => setIsAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-sky-50 hover:text-sky-600 transition-colors"
                  >
                    <RotateCcw size={15} className="text-gray-400" />
                    <span>{t("account.returns")}</span>
                  </Link>
                  <div className="my-1 border-t border-gray-100"></div>
                  <button
                    onClick={() => {
                      logout();
                      setIsAccountOpen(false);
                      router.push("/");
                    }}
                    className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut size={15} className="text-red-500" />
                    <span>{t("account.logout")}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Shopping Cart Button & Hover Preview */}
          <div 
            className="relative"
            onMouseEnter={() => setIsCartHovered(true)}
            onMouseLeave={() => setIsCartHovered(false)}
          >
            <button
              onClick={() => toggleDrawer(true)}
              className="flex items-center gap-2.5 p-1.5 rounded-lg text-gray-700 hover:text-[#2997E8] hover:bg-white/80 transition-colors group"
              aria-label={`Shopping Cart with ${!isRestoring && hasHydrated ? totalItems : 0} items`}
            >
              <div className={`relative w-9 h-9 rounded-full bg-white group-hover:bg-sky-50 text-gray-700 group-hover:text-[#2997E8] flex items-center justify-center border border-[#D6EBFF] shadow-2xs transition-all ${cartBouncing ? "animate-cart-bounce" : ""}`}>
                <ShoppingCart size={19} />
                {!isRestoring && hasHydrated && totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-[#F85606] text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-xs">
                    {totalItems > 99 ? "99+" : totalItems}
                  </span>
                )}
              </div>
              <div className="text-left hidden xl:block">
                <p className="text-[11px] text-[#71869A] font-medium leading-tight">Cart</p>
                <p className="text-xs font-bold text-[#F85606] leading-tight">
                  {isRestoring || !hasHydrated ? (
                    <span className="inline-block w-12 h-3 bg-gray-200/80 rounded animate-pulse" />
                  ) : totalItems > 0 ? (
                    `Rs. ${totalPrice.toLocaleString()}`
                  ) : (
                    "Rs. 0"
                  )}
                </p>
              </div>
            </button>

            {/* Quick Cart Hover Dropdown Preview */}
            {isCartHovered && mounted && items.length > 0 && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150 hidden md:block">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2 mb-3">
                  <span className="text-xs font-bold text-gray-700">Recently Added ({totalItems})</span>
                  <Link 
                    href="/checkout"
                    onClick={() => setIsCartHovered(false)}
                    className="text-[11px] text-[#2997E8] font-semibold hover:underline"
                  >
                    View All
                  </Link>
                </div>
                <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                  {items.slice(0, 3).map((item) => (
                    <div key={item.product.id} className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden relative shrink-0 border border-gray-200">
                        <Image
                          src={item.product.images?.[0] || "/icon.png"}
                          alt={item.product.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-800 truncate">{item.product.name}</p>
                        <p className="text-[11px] text-gray-500">Qty: {item.quantity}</p>
                      </div>
                      <span className="text-xs font-bold text-[#F85606]">
                        Rs. {(item.product.basePrice * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-gray-100 pt-3 mt-3 flex items-center justify-between">
                  <span className="text-xs text-gray-500">Subtotal:</span>
                  <span className="text-sm font-bold text-gray-900">Rs. {totalPrice.toLocaleString()}</span>
                </div>
                <button
                  onClick={() => {
                    setIsCartHovered(false);
                    toggleDrawer(true);
                  }}
                  className="w-full mt-3 py-2 px-4 rounded-lg bg-[#F85606] hover:bg-[#e04e05] active:scale-[0.98] text-white text-xs font-bold transition-all shadow-xs"
                >
                  {t("cart.checkout")}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Search Bar Row */}
      <div className="px-4 pb-3 md:hidden">
        <form onSubmit={handleSearchSubmit} className="flex items-center rounded-lg overflow-hidden border border-[#D6EBFF] focus-within:border-[#2997E8] bg-white shadow-xs">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("search.placeholder")}
            className="w-full py-2 px-3 text-xs text-[#263746] bg-transparent placeholder-[#71869A] focus:outline-none"
          />
          <button
            type="submit"
            className="bg-[#F85606] hover:bg-[#e04e05] text-white px-4 py-2 flex items-center justify-center font-bold transition-colors"
            aria-label="Search"
          >
            <Search size={16} />
          </button>
        </form>
      </div>
    </header>
  );
}
