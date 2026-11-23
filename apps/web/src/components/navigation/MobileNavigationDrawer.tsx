"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { 
  X, 
  ChevronDown, 
  User, 
  LogIn, 
  UserPlus, 
  Store, 
  HelpCircle, 
  Package, 
  LogOut, 
  Sparkles,
  Zap,
  Globe
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useLanguageStore } from "@/store/language-store";

interface ActiveCategory {
  name: string;
  slug: string;
  count: number;
  subcategories: string[];
}

interface MobileNavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileNavigationDrawer({
  isOpen,
  onClose
}: MobileNavigationDrawerProps) {
  const { user, logout, toggleAuthPortal } = useAuthStore();
  const { language, setLanguage, t } = useLanguageStore();

  const [categories, setCategories] = useState<ActiveCategory[]>([]);
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchCats() {
      try {
        const res = await fetch("/api/catalog/categories");
        if (res.ok) {
          const json = await res.json();
          if (json?.data && Array.isArray(json.data)) {
            setCategories(json.data);
          }
        }
      } catch (e) {
        // ignore
      }
    }
    if (isOpen) {
      fetchCats();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const toggleCategory = (id: string) => {
    setExpandedCategoryId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="fixed inset-0 z-[150] flex lg:hidden">
      {/* Backdrop */}
      <div 
        onClick={onClose} 
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity" 
      />

      {/* Drawer Container */}
      <div className="relative w-80 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-250">
        {/* Drawer Header */}
        <div className="p-4 bg-[#F85606] text-white flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-xl tracking-tight">Gorkhacart</span>
            <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-bold">
              🇳🇵 Made in Nepal
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
            aria-label="Close Navigation"
          >
            <X size={18} />
          </button>
        </div>

        {/* User Account Section */}
        <div className="p-4 bg-sky-50/60 border-b border-sky-100">
          {user ? (
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-sky-500 text-white flex items-center justify-center font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900 truncate">{user.name}</p>
                  <p className="text-xs text-gray-500 truncate">{user.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  href="/profile"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-gray-700 text-center hover:bg-gray-50"
                >
                  My Account
                </Link>
                <button
                  onClick={() => {
                    logout();
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-600 text-center hover:bg-red-100"
                >
                  Logout
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-gray-600">Sign in for orders, wishlist, and vouchers</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    onClose();
                    toggleAuthPortal(true);
                  }}
                  className="py-2 px-3 rounded-lg bg-sky-500 text-white text-xs font-bold text-center flex items-center justify-center gap-1 shadow-2xs hover:bg-sky-600 transition-colors"
                >
                  <LogIn size={13} />
                  <span>Login</span>
                </button>
                <Link
                  href="/signup"
                  onClick={onClose}
                  className="py-2 px-3 rounded-lg bg-white border border-gray-200 text-xs font-bold text-gray-800 text-center flex items-center justify-center gap-1"
                >
                  <UserPlus size={13} />
                  <span>Sign Up</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Categories Accordion */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
          {/* Quick Links */}
          <div className="p-3 space-y-1 bg-gray-50/50">
            <Link
              href="/deals"
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-sky-600 rounded-lg hover:bg-sky-50 transition-colors"
            >
              <Zap size={15} className="fill-current text-sky-500" />
              <span>Flash Deals & Best Prices</span>
            </Link>
            <Link
              href="/catalog?tag=made-in-nepal"
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-emerald-700 rounded-lg hover:bg-emerald-50 transition-colors"
            >
              <span>🇳🇵 Authentic Made in Nepal Products</span>
            </Link>
          </div>

          {/* Dynamic Product Categories from added items */}
          <div className="p-2">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider px-3 py-2">
              Browse Categories
            </p>
            <div className="space-y-1">
              {categories.length === 0 ? (
                <div className="px-3 py-2 text-xs text-gray-500 italic">
                  Categories will be added here based on added products.
                </div>
              ) : (
                categories.map((cat) => {
                  const isExpanded = expandedCategoryId === cat.slug;

                  return (
                    <div key={cat.slug} className="rounded-lg overflow-hidden">
                      <button
                        onClick={() => toggleCategory(cat.slug)}
                        className={`w-full px-3 py-2.5 text-xs font-semibold flex items-center justify-between transition-colors ${
                          isExpanded ? "bg-sky-50 text-sky-600" : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span>{cat.name}</span>
                          <span className="text-[10px] text-gray-400 font-normal">
                            ({cat.count})
                          </span>
                        </span>
                        <ChevronDown
                          size={15}
                          className={`text-gray-400 transition-transform duration-200 ${
                            isExpanded ? "rotate-180 text-sky-600" : ""
                          }`}
                        />
                      </button>

                      {/* Accordion Subcategories */}
                      {isExpanded && (
                        <div className="bg-gray-50/70 px-4 py-2 space-y-2 animate-in fade-in duration-150">
                          {cat.subcategories.length > 0 && (
                            <div className="space-y-1">
                              <div className="space-y-0.5 pl-2 border-l-2 border-sky-200">
                                {cat.subcategories.map((sub, iIdx) => (
                                  <Link
                                    key={iIdx}
                                    href={`/catalog?category=${cat.slug}&sub=${encodeURIComponent(sub)}`}
                                    onClick={onClose}
                                    className="block py-1 text-xs text-gray-600 hover:text-sky-600"
                                  >
                                    {sub}
                                  </Link>
                                ))}
                              </div>
                            </div>
                          )}
                          <Link
                            href={`/catalog?category=${cat.slug}`}
                            onClick={onClose}
                            className="block text-xs font-bold text-sky-600 pt-1"
                          >
                            View all in {cat.name} →
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Supporting Navigation Links */}
          <div className="p-3 space-y-1">
            

            <Link
              href="/track-order"
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <Package size={15} className="text-gray-400" />
              <span>Track Your Order</span>
            </Link>
            <Link
              href="/help"
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <HelpCircle size={15} className="text-gray-400" />
              <span>Help Center & Support</span>
            </Link>
          </div>
        </div>

        {/* Bottom Language Switcher */}
        <div className="p-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600">
          <div className="flex items-center gap-1.5 font-medium">
            <Globe size={14} />
            <span>Language:</span>
          </div>
          <div className="flex gap-1 bg-white p-0.5 rounded-lg border border-gray-200">
            <button
              onClick={() => setLanguage("en")}
              className={`px-2 py-1 rounded text-xs font-bold transition-colors ${
                language === "en" ? "bg-sky-500 text-white" : "text-gray-600"
              }`}
            >
              English
            </button>
            <button
              onClick={() => setLanguage("ne")}
              className={`px-2 py-1 rounded text-xs font-bold transition-colors ${
                language === "ne" ? "bg-sky-500 text-white" : "text-gray-600"
              }`}
            >
              नेपाली
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
