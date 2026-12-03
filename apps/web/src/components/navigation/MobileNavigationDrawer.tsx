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
      <div className="relative w-80 max-w-[85vw] bg-surface-primary h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-250">
        {/* Drawer Header */}
        <div className="p-4 bg-surface-info-soft text-text-primary border-b border-border-default flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-xl tracking-tight text-text-primary">Gorkhacart</span>
            <span className="text-[10px] bg-surface-primary text-text-info border border-border-default px-2 py-0.5 rounded-full font-medium">
              🇳🇵 Made in Nepal
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-surface-primary hover:bg-surface-secondary text-text-secondary border border-border-default flex items-center justify-center transition-colors"
            aria-label="Close Navigation"
          >
            <X size={18} />
          </button>
        </div>

        {/* User Account Section */}
        <div className="p-4 bg-surface-info-soft border-b border-border-default">
          {user ? (
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent-info text-text-inverse flex items-center justify-center font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text-primary truncate">{user.name}</p>
                  <p className="text-xs text-text-secondary truncate">{user.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  href="/profile"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded-lg bg-surface-primary border border-border-default text-xs font-semibold text-text-primary text-center hover:bg-surface-elevated"
                >
                  My Account
                </Link>
                <button
                  onClick={() => {
                    logout();
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-surface-danger-soft border border-border-default text-text-danger text-xs font-semibold text-center hover:opacity-90"
                >
                  Logout
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-text-secondary">Sign in for orders, wishlist, and vouchers</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    onClose();
                    toggleAuthPortal(true);
                  }}
                  className="py-2 px-3 rounded-lg bg-accent-info text-text-inverse text-xs font-bold text-center flex items-center justify-center gap-1 shadow-2xs hover:opacity-90 transition-colors"
                >
                  <LogIn size={13} />
                  <span>Login</span>
                </button>
                <Link
                  href="/signup"
                  onClick={onClose}
                  className="py-2 px-3 rounded-lg bg-surface-primary border border-border-default text-xs font-bold text-text-primary text-center flex items-center justify-center gap-1"
                >
                  <UserPlus size={13} />
                  <span>Sign Up</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Categories Accordion */}
        <div className="flex-1 overflow-y-auto divide-y divide-border-subtle">
          {/* Quick Links */}
          <div className="p-3 space-y-1 bg-surface-secondary">
            <Link
              href="/deals"
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-text-info rounded-lg hover:bg-surface-info-soft transition-colors"
            >
              <Zap size={15} className="fill-current text-text-info" />
              <span>Flash Deals & Best Prices</span>
            </Link>
            <Link
              href="/catalog?tag=made-in-nepal"
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-text-success rounded-lg hover:bg-surface-success-soft transition-colors"
            >
              <span>🇳🇵 Authentic Made in Nepal Products</span>
            </Link>
          </div>

          {/* Dynamic Product Categories (Rendered only when added products decide categories) */}
          {categories.length > 0 && (
            <div className="p-2">
              <p className="text-[11px] font-medium text-text-muted uppercase tracking-wider px-3 py-2">
                Categories
              </p>
              <div className="space-y-1">
                {categories.map((cat) => {
                  const isExpanded = expandedCategoryId === cat.slug;

                  return (
                    <div key={cat.slug} className="rounded-lg overflow-hidden">
                      <button
                        onClick={() => toggleCategory(cat.slug)}
                        className={`w-full px-3 py-2.5 text-xs font-medium flex items-center justify-between transition-colors ${isExpanded ? "bg-surface-info-soft text-text-info" : "text-text-primary hover:bg-surface-secondary"
                          }`}
                      >
                        <span className="flex items-center gap-2">
                          <span>{cat.name}</span>
                          <span className="text-[11px] text-text-muted font-normal">
                            ({cat.count})
                          </span>
                        </span>
                        <ChevronDown
                          size={15}
                          aria-hidden="true"
                          className={`text-text-muted transition-transform duration-200 ${isExpanded ? "rotate-180 text-text-info" : ""
                            }`}
                        />
                      </button>

                      {/* Accordion Subcategories */}
                      {isExpanded && (
                        <div className="bg-surface-secondary px-4 py-2 space-y-2 animate-in fade-in duration-150">
                          {cat.subcategories.length > 0 && (
                            <div className="space-y-1">
                              <div className="space-y-0.5 pl-2 border-l-2 border-border-default">
                                {cat.subcategories.map((sub, iIdx) => (
                                  <Link
                                    key={iIdx}
                                    href={`/catalog?category=${cat.slug}&sub=${encodeURIComponent(sub)}`}
                                    onClick={onClose}
                                    className="block py-1 text-xs text-text-secondary hover:text-text-info"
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
                            className="block text-xs font-medium text-text-info pt-1 hover:underline"
                          >
                            View all in {cat.name} →
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Supporting Navigation Links */}
          <div className="p-3 space-y-1">


            <Link
              href="/track-order"
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-text-primary rounded-lg hover:bg-surface-secondary transition-colors"
            >
              <Package size={15} className="text-text-muted" aria-hidden="true" />
              <span>Track Your Order</span>
            </Link>
            <Link
              href="/help"
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-text-primary rounded-lg hover:bg-surface-secondary transition-colors"
            >
              <HelpCircle size={15} className="text-text-muted" aria-hidden="true" />
              <span>Help Center & Support</span>
            </Link>
          </div>
        </div>

        {/* Bottom Language Switcher */}
        <div className="p-3 bg-surface-secondary border-t border-border-default flex items-center justify-between text-xs text-text-secondary">
          <div className="flex items-center gap-1.5 font-medium">
            <Globe size={14} aria-hidden="true" />
            <span>Language:</span>
          </div>
          <div className="flex gap-1 bg-surface-primary p-0.5 rounded-lg border border-border-default">
            <button
              onClick={() => setLanguage("en")}
              className={`px-2 py-1 rounded text-xs font-bold transition-colors ${language === "en" ? "bg-accent-info text-text-inverse" : "text-text-secondary hover:text-text-primary"
                }`}
            >
              English
            </button>
            <button
              onClick={() => setLanguage("ne")}
              className={`px-2 py-1 rounded text-xs font-bold transition-colors ${language === "ne" ? "bg-accent-info text-text-inverse" : "text-text-secondary hover:text-text-primary"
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
