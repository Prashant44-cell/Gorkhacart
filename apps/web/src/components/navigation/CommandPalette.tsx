"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Home,
  ShoppingBag,
  Zap,
  Truck,
  HelpCircle,
  FileText,
  RotateCcw,
  Info,
  User as UserIcon,
  ShoppingCart,
  Languages,
  LogOut,
  LogIn,
  TrendingUp,
  Package,
  MapPin,
  Database,
  Sliders,
  PlusCircle,
  Download,
  ArrowRight,
  Clock,
  X,
  CornerDownLeft,
  Command as CommandIcon,
  Sparkles,
} from "lucide-react";
import { useCommandPaletteStore, CommandItem } from "@/store/command-palette-store";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cart-store";
import { useLanguageStore } from "@/store/language-store";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; size?: number }>> = {
  Home,
  ShoppingBag,
  Zap,
  Truck,
  HelpCircle,
  FileText,
  RotateCcw,
  Info,
  User: UserIcon,
  ShoppingCart,
  Languages,
  LogOut,
  LogIn,
  TrendingUp,
  Package,
  MapPin,
  Database,
  Sliders,
  PlusCircle,
  Download,
  Clock,
  Sparkles,
};

export function CommandPalette() {
  const router = useRouter();
  const { isOpen, query, setQuery, close, toggle, recentCommands, addRecentCommand } =
    useCommandPaletteStore();
  const { user, logout, toggleAuthPortal } = useAuthStore();
  const { toggleDrawer } = useCartStore();
  const { language, setLanguage } = useLanguageStore();

  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Global Keyboard Trap for Cmd+K / Ctrl+K and Esc
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggle();
      } else if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        close();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, toggle, close]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setSelectedIndex(0);
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Base Registry of Commands
  const baseCommands = useMemo<CommandItem[]>(() => {
    const isAdmin = user?.role === "admin";

    const items: CommandItem[] = [
      // Storefront Navigation
      {
        id: "nav-home",
        title: "Storefront Home",
        subtitle: "Browse featured products and categories across Nepal",
        category: "Storefront",
        iconName: "Home",
        href: "/",
        keywords: ["home", "main", "store", "gorkhakart", "nepal"],
      },
      {
        id: "nav-catalog",
        title: "Explore Catalog",
        subtitle: "Browse all products, categories, brands, and deals",
        category: "Storefront",
        iconName: "ShoppingBag",
        href: "/catalog",
        keywords: ["shop", "catalog", "browse", "products", "items"],
      },
      {
        id: "nav-deals",
        title: "Flash Deals ⚡",
        subtitle: "Limited-time discounts up to 50% off",
        category: "Storefront",
        iconName: "Zap",
        href: "/deals",
        keywords: ["deals", "flash", "sales", "discount", "offer"],
      },
      {
        id: "nav-made-in-nepal",
        title: "Made in Nepal 🇳🇵",
        subtitle: "Authentic local artisans, handicrafts, and organic goods",
        category: "Storefront",
        iconName: "Sparkles",
        href: "/catalog?tag=made-in-nepal",
        keywords: ["nepal", "local", "handicraft", "organic", "dhaka", "khukuri"],
      },
      {
        id: "nav-track-order",
        title: "Track Order",
        subtitle: "Real-time parcel shipment status across 77 districts",
        category: "Storefront",
        iconName: "Truck",
        href: "/track-order",
        keywords: ["track", "shipment", "parcel", "delivery", "status"],
      },
      {
        id: "nav-help",
        title: "Customer Help Center",
        subtitle: "Customer support, contact info, and FAQs",
        category: "Storefront",
        iconName: "HelpCircle",
        href: "/help",
        keywords: ["help", "support", "faq", "customer", "contact"],
      },
      {
        id: "nav-terms",
        title: "Terms of Service",
        subtitle: "Platform usage terms and conditions",
        category: "Storefront",
        iconName: "FileText",
        href: "/terms",
        keywords: ["terms", "legal", "conditions"],
      },
      {
        id: "nav-privacy",
        title: "Privacy Policy",
        subtitle: "Data protection and privacy guidelines",
        category: "Storefront",
        iconName: "FileText",
        href: "/privacy",
        keywords: ["privacy", "policy", "security", "data"],
      },
      {
        id: "nav-refunds",
        title: "Refund & Return Policy",
        subtitle: "7-day easy returns and buyer guarantee",
        category: "Storefront",
        iconName: "RotateCcw",
        href: "/refunds",
        keywords: ["refund", "returns", "exchange", "guarantee"],
      },
      {
        id: "nav-about",
        title: "About Gorkhacart",
        subtitle: "Our mission to empower Nepali artisans and vendors",
        category: "Storefront",
        iconName: "Info",
        href: "/about",
        keywords: ["about", "mission", "company", "nepal"],
      },

      // Customer Actions
      {
        id: "action-profile",
        title: "My Profile & Account",
        subtitle: "Manage personal details, addresses, and security",
        category: "Customer",
        iconName: "User",
        href: "/profile",
        keywords: ["account", "profile", "settings", "user", "address"],
      },
      {
        id: "action-orders",
        title: "My Orders",
        subtitle: "View order history, active shipments, and invoices",
        category: "Customer",
        iconName: "Package",
        href: "/profile#orders",
        keywords: ["orders", "history", "purchases", "invoices"],
      },
      {
        id: "action-cart",
        title: "Open Shopping Cart",
        subtitle: "Review items in cart and proceed to checkout",
        category: "Customer",
        iconName: "ShoppingCart",
        action: () => toggleDrawer(true),
        keywords: ["cart", "checkout", "basket", "items", "buy"],
      },
      {
        id: "action-language",
        title: language === "en" ? "भाषा बदल्नुहोस् (Switch to Nepali)" : "Switch Language to English",
        subtitle: `Current active language: ${language === "en" ? "English" : "नेपाली"}`,
        category: "Customer",
        iconName: "Languages",
        action: () => setLanguage(language === "en" ? "ne" : "en"),
        keywords: ["language", "nepali", "english", "bhasa", "translate"],
      },
    ];

    if (user) {
      items.push({
        id: "action-logout",
        title: "Sign Out",
        subtitle: `Signed in as ${user.email || user.name}`,
        category: "Customer",
        iconName: "LogOut",
        action: () => {
          logout().catch(() => { });
        },
        keywords: ["logout", "signout", "exit"],
      });
    } else {
      items.push({
        id: "action-login",
        title: "Sign In / Register",
        subtitle: "Access your account with Email and Password",
        category: "Customer",
        iconName: "LogIn",
        action: () => toggleAuthPortal(true),
        keywords: ["login", "signin", "register", "signup", "auth"],
      });
    }

    // Permission-Gated Admin Operations
    if (isAdmin) {
      items.push(
        {
          id: "admin-orders",
          title: "Admin: Orders Control Center",
          subtitle: "Dispatch, update statuses, and monitor customer shipments",
          category: "Admin",
          iconName: "Truck",
          href: "/admin?tab=orders",
          adminOnly: true,
          keywords: ["admin", "orders", "dispatch", "fulfillment"],
        },
        {
          id: "admin-inventory",
          title: "Admin: Inventory Ledger",
          subtitle: "Real-time stock balance, movement logs & SKU adjustments",
          category: "Admin",
          iconName: "Package",
          href: "/admin?tab=inventory",
          adminOnly: true,
          keywords: ["admin", "inventory", "stock", "warehouse", "sku"],
        },
        {
          id: "admin-delivery-rates",
          title: "Admin: Delivery Rates & Hub",
          subtitle: "Configure store dispatch location and district delivery rates",
          category: "Admin",
          iconName: "MapPin",
          href: "/admin?tab=delivery-rates",
          adminOnly: true,
          keywords: ["admin", "delivery", "rates", "hub", "shipping", "districts"],
        },
        {
          id: "admin-products",
          title: "Admin: Catalog Manager",
          subtitle: "Manage, edit, verify, or archive product listings",
          category: "Admin",
          iconName: "Sliders",
          href: "/admin/products",
          adminOnly: true,
          keywords: ["admin", "products", "manage", "catalog", "edit"],
        },
        {
          id: "admin-new-product",
          title: "Admin: Add New Product",
          subtitle: "Create new product with images, variants, and pricing",
          category: "Admin",
          iconName: "PlusCircle",
          href: "/admin/products#new",
          adminOnly: true,
          keywords: ["admin", "create", "new product", "add"],
        },
        {
          id: "admin-delivery-partners",
          title: "Admin: Delivery Partners Directory",
          subtitle: "Manage 3PL couriers, fleet integrations, and SLAs",
          category: "Admin",
          iconName: "Truck",
          href: "/admin/delivery-partners",
          adminOnly: true,
          keywords: ["admin", "courier", "delivery", "partners", "logistics"],
        },
        {
          id: "admin-export-orders",
          title: "Admin: Export Orders CSV",
          subtitle: "Download all orders ledger with customer and dispatch info",
          category: "Admin",
          iconName: "Download",
          action: () => {
            if (typeof window !== "undefined") {
              window.open("/api/admin/database?action=export&type=orders", "_blank");
            }
          },
          adminOnly: true,
          keywords: ["admin", "export", "orders", "csv", "download"],
        },
        {
          id: "admin-export-tax",
          title: "Admin: Export Nepal Tax (VAT) CSV",
          subtitle: "13% VAT reports formatted for Inland Revenue Department (IRD)",
          category: "Admin",
          iconName: "Download",
          action: () => {
            if (typeof window !== "undefined") {
              window.open("/api/admin/database?action=export&type=tax", "_blank");
            }
          },
          adminOnly: true,
          keywords: ["admin", "export", "tax", "vat", "ird", "csv"],
        },
        {
          id: "admin-export-inventory",
          title: "Admin: Export Inventory CSV",
          subtitle: "Download warehouse stock ledger and valuation report",
          category: "Admin",
          iconName: "Download",
          action: () => {
            if (typeof window !== "undefined") {
              window.open("/api/admin/database?action=export&type=inventory", "_blank");
            }
          },
          adminOnly: true,
          keywords: ["admin", "export", "inventory", "stock", "csv"],
        }
      );
    }

    return items;
  }, [user, language, setLanguage, logout, toggleDrawer, toggleAuthPortal]);

  // Filter commands by query
  const filteredCommands = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();

    if (!q) {
      // Empty query: Show recent items (if any) followed by top storefront & admin commands
      const recentValid = recentCommands
        .map((rec) => {
          const match = baseCommands.find((c) => c.id === rec.id);
          return match ? { ...match, category: "Recent" as const } : null;
        })
        .filter(Boolean) as CommandItem[];

      const rest = baseCommands.filter(
        (c) => !recentValid.some((r) => r.id === c.id)
      );

      return [...recentValid, ...rest];
    }

    // Matching logic
    const matched = baseCommands.filter((cmd) => {
      const titleMatch = cmd.title.toLowerCase().includes(q);
      const subMatch = cmd.subtitle?.toLowerCase().includes(q);
      const catMatch = cmd.category.toLowerCase().includes(q);
      const keywordMatch = cmd.keywords?.some((k) => k.toLowerCase().includes(q));
      return titleMatch || subMatch || catMatch || keywordMatch;
    });

    // Also include a dynamic "Live Catalog Search" action if query has length
    const catalogSearchCommand: CommandItem = {
      id: `live-search-${q}`,
      title: `Search Catalog for "${q}"`,
      subtitle: "Execute search across all products and categories",
      category: "Catalog",
      iconName: "Search",
      href: `/catalog?q=${encodeURIComponent(q)}`,
      keywords: [q],
    };

    return [catalogSearchCommand, ...matched];
  }, [query, baseCommands, recentCommands]);

  // Reset selected index when filtered list changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredCommands.length, query]);

  // Execute a command
  const executeCommand = useCallback(
    (cmd: CommandItem) => {
      // Add to recent if not a transient search command
      if (!cmd.id.startsWith("live-search-")) {
        addRecentCommand(cmd);
      }
      close();

      if (cmd.action) {
        cmd.action();
      } else if (cmd.href) {
        router.push(cmd.href);
      }
    },
    [addRecentCommand, close, router]
  );

  // Keyboard navigation inside list
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredCommands.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev - 1 < 0 ? Math.max(0, filteredCommands.length - 1) : prev - 1
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const selected = filteredCommands[selectedIndex];
      if (selected) {
        executeCommand(selected);
      }
    }
  };

  // Scroll active item into view
  useEffect(() => {
    const activeEl = listRef.current?.querySelector(`[data-index="${selectedIndex}"]`);
    if (activeEl && typeof activeEl.scrollIntoView === "function") {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Palette"
      style={{ backgroundColor: "var(--surface-overlay)" }}
      className="fixed inset-0 z-[200] backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4 overflow-y-auto animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        className="w-full max-w-2xl bg-surface-elevated text-text-primary rounded-2xl shadow-2xl border border-border-default overflow-hidden flex flex-col max-h-[80vh] transition-all transform scale-100 animate-in zoom-in-95 duration-150"
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div className="relative flex items-center px-4 py-3.5 border-b border-border-subtle bg-surface-secondary">
          <Search className="text-text-muted shrink-0 mr-3" size={20} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, search catalog, or navigate pages..."
            className="no-floating-input w-full bg-transparent text-sm text-text-primary placeholder:text-placeholder-text focus:outline-none border-none"
            aria-label="Search commands"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="p-1.5 text-text-muted hover:text-text-primary rounded-md transition-colors mr-2 focus-visible:outline-2 focus-visible:outline-focus-ring"
              aria-label="Clear query"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-text-muted bg-surface-primary border border-border-default rounded-md shadow-2xs">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto p-2 divide-y divide-border-subtle max-h-[60vh] focus:outline-none"
          tabIndex={-1}
        >
          {filteredCommands.length === 0 ? (
            <div className="py-12 text-center text-text-secondary">
              <p className="text-sm font-semibold text-text-primary">No results found for &quot;{query}&quot;</p>
              <p className="text-xs text-text-muted mt-1">
                Try searching for orders, inventory, catalog, or deals
              </p>
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const IconComponent = (cmd.iconName && ICON_MAP[cmd.iconName]) || ArrowRight;
              const isSelected = idx === selectedIndex;

              return (
                <div
                  key={cmd.id}
                  data-index={idx}
                  onClick={() => executeCommand(cmd)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl cursor-pointer transition-colors text-left group min-h-[44px] ${isSelected
                    ? "bg-surface-info-soft text-text-primary ring-1 ring-inset ring-border-default"
                    : "hover:bg-surface-secondary text-text-primary"
                    }`}
                >
                  <div className="flex items-center gap-3 min-w-0 pr-3">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${isSelected
                        ? "bg-accent-info text-text-inverse shadow-xs"
                        : "bg-surface-secondary text-text-secondary group-hover:bg-surface-header group-hover:text-text-primary"
                        }`}
                    >
                      <IconComponent size={16} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold truncate leading-tight text-text-primary">
                          {cmd.title}
                        </span>
                        {cmd.adminOnly && (
                          <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-surface-warning-soft text-text-warning border border-border-default uppercase tracking-wider shrink-0">
                            Admin
                          </span>
                        )}
                        {cmd.category === "Recent" && (
                          <span className="text-[11px] font-medium text-text-muted flex items-center gap-0.5 shrink-0">
                            <Clock size={10} aria-hidden="true" /> Recent
                          </span>
                        )}
                      </div>
                      {cmd.subtitle && (
                        <p className="text-xs text-text-secondary truncate mt-0.5">
                          {cmd.subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center">
                    {isSelected ? (
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-text-info bg-surface-primary border border-border-default px-2 py-0.5 rounded-md">
                        <CornerDownLeft size={12} aria-hidden="true" />
                        Select
                      </span>
                    ) : (
                      <span className="text-xs text-text-muted capitalize hidden sm:inline-block">
                        {cmd.category}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Navigation Bar */}
        <div className="px-4 py-2.5 bg-surface-secondary border-t border-border-subtle flex items-center justify-between text-xs text-text-secondary">
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 bg-surface-primary border border-border-default rounded text-[11px] font-mono text-text-primary shadow-2xs">
                ↑
              </kbd>
              <kbd className="px-1.5 py-0.5 bg-surface-primary border border-border-default rounded text-[11px] font-mono text-text-primary shadow-2xs">
                ↓
              </kbd>
              <span>to navigate</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 bg-surface-primary border border-border-default rounded text-[11px] font-mono text-text-primary shadow-2xs">
                ↵
              </kbd>
              <span>to select</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 bg-surface-primary border border-border-default rounded text-[11px] font-mono text-text-primary shadow-2xs">
                esc
              </kbd>
              <span>to dismiss</span>
            </span>
          </div>

          <div className="flex items-center gap-1 text-text-muted font-medium">
            <CommandIcon size={12} aria-hidden="true" />
            <span>Gorkhacart Command</span>
          </div>
        </div>
      </div>
    </div>
  );
}
