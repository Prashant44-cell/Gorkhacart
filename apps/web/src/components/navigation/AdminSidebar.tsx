"use client";

import React, { useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import {
  TrendingUp,
  Truck,
  Package,
  MapPin,
  Database,
  Sliders,
  ShieldCheck,
  ExternalLink,
  PanelLeftClose,
  PanelLeft,
  X,
  Store,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  badge?: string;
  isTab?: boolean;
  tabKey?: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "orders",
    label: "Orders Management",
    href: "/admin?tab=orders",
    icon: Truck,
    badge: "Live",
    isTab: true,
    tabKey: "orders",
  },
  {
    id: "inventory",
    label: "Inventory Ledger",
    href: "/admin?tab=inventory",
    icon: Package,
    isTab: true,
    tabKey: "inventory",
  },
  {
    id: "delivery-rates",
    label: "Delivery Rates & Hub",
    href: "/admin?tab=delivery-rates",
    icon: MapPin,
    isTab: true,
    tabKey: "delivery-rates",
  },
  {
    id: "products",
    label: "Manage Catalog",
    href: "/admin/products",
    icon: Sliders,
  },
  {
    id: "delivery-partners",
    label: "Delivery Partners",
    href: "/admin/delivery-partners",
    icon: ShieldCheck,
  },
];

interface AdminSidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AdminSidebar({
  isCollapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "orders";

  const isMounted = useRef(false);

  // Auto-close mobile drawer upon route or tab transition (after initial mount)
  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
      return;
    }
    onCloseMobile();
  }, [pathname, searchParams, onCloseMobile]);

  const isItemActive = (item: NavItem) => {
    if (item.isTab) {
      if (item.tabKey === "orders") {
        return pathname === "/admin" && (currentTab === "orders" || !searchParams.get("tab"));
      }
      return pathname === "/admin" && currentTab === item.tabKey;
    }
    return pathname.startsWith(item.href);
  };

  const renderContent = (isMobile: boolean) => {
    const effectiveCollapsed = isMobile ? false : isCollapsed;

    return (
      <div className="flex flex-col h-full bg-white text-slate-800 select-none border-r border-slate-200/90 shadow-2xs">
        {/* Brand Header */}
        <div
          className={`flex items-center justify-between border-b border-slate-100 bg-[#EAF5FF]/40 transition-all ${effectiveCollapsed ? "px-2 py-4 justify-center" : "px-4 py-4"
            }`}
        >
          <Link
            href="/admin"
            className="flex items-center gap-3 group focus:outline-none focus:ring-2 focus:ring-[#0284c7] rounded-xl p-1 transition-transform hover:scale-[1.01]"
          >
            <div className="relative w-9 h-9 rounded-xl bg-white border border-[#D6EBFF] shadow-xs flex items-center justify-center p-1 shrink-0 overflow-hidden">
              <Image
                src="/icon.png"
                alt="Gorkhacart"
                width={30}
                height={30}
                className="object-contain"
              />
            </div>
            {!effectiveCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-outfit font-black text-base tracking-tight text-[#263746] leading-none">
                  Gorkha<span className="text-[#F85606]">cart</span>
                </span>
                <span className="text-[10px] font-bold tracking-wider text-[#0284c7] uppercase mt-0.5">
                  Admin Operations 🇳🇵
                </span>
              </div>
            )}
          </Link>

          {/* Mobile Close Button (Mobile only) */}
          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
              aria-label="Close admin navigation menu"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1 scrollbar-thin scrollbar-thumb-slate-200">
          {!effectiveCollapsed && (
            <div className="px-3 pb-2 pt-1">
              <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
                Operations & Control
              </p>
            </div>
          )}

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item);

            return (
              <div key={item.id} className="relative group">
                <Link
                  href={item.href}
                  className={`w-full flex items-center gap-3 rounded-xl transition-all min-h-[44px] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0284c7] ${effectiveCollapsed ? "justify-center px-0 py-2.5" : "px-3.5 py-2.5"
                    } ${active
                      ? "bg-[#EAF5FF] text-[#0284c7] font-bold border-l-4 border-[#F85606] shadow-2xs"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon
                    size={18}
                    className={`shrink-0 transition-transform ${active ? "text-[#0284c7] scale-105" : "text-slate-400 group-hover:text-slate-700"
                      }`}
                  />
                  {!effectiveCollapsed && (
                    <span className="truncate flex-1 text-left">{item.label}</span>
                  )}
                  {!effectiveCollapsed && item.badge && (
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider ${active
                        ? "bg-[#0284c7] text-white shadow-2xs"
                        : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>

                {/* Floating Tooltip in Collapsed Mode (Desktop Only) */}
                {effectiveCollapsed && (
                  <div
                    role="tooltip"
                    className="hidden lg:block absolute left-full ml-3 top-1/2 -translate-y-1/2 py-1.5 px-3 bg-slate-900 border border-slate-700 text-white text-xs font-semibold rounded-xl shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{item.label}</span>
                      {item.badge && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-500/30 text-emerald-300 font-bold">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer / Utility Actions */}
        <div className="p-2.5 border-t border-slate-100 bg-slate-50/60 space-y-1">
          {/* Return to Storefront */}
          <div className="relative group">
            <Link
              href="/"
              className={`w-full flex items-center gap-3 rounded-xl transition-colors min-h-[44px] text-xs font-semibold text-slate-600 hover:bg-white hover:text-[#0284c7] hover:shadow-2xs border border-transparent hover:border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0284c7] ${effectiveCollapsed ? "justify-center px-0 py-2.5" : "px-3.5 py-2.5"
                }`}
            >
              <ExternalLink size={17} className="shrink-0 text-slate-400 group-hover:text-[#0284c7]" />
              {!effectiveCollapsed && <span className="truncate">Storefront View</span>}
            </Link>
            {effectiveCollapsed && (
              <div
                role="tooltip"
                className="hidden lg:block absolute left-full ml-3 top-1/2 -translate-y-1/2 py-1.5 px-3 bg-slate-900 border border-slate-700 text-white text-xs font-semibold rounded-xl shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50"
              >
                Storefront View
              </div>
            )}
          </div>

          {/* Desktop Collapse / Expand Toggle (Desktop only) */}
          {!isMobile && (
            <div className="hidden lg:block relative group">
              <button
                type="button"
                onClick={onToggleCollapse}
                className={`w-full flex items-center gap-3 rounded-xl transition-colors min-h-[44px] text-xs font-semibold text-slate-500 hover:bg-white hover:text-slate-900 hover:shadow-2xs border border-transparent hover:border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0284c7] ${effectiveCollapsed ? "justify-center px-0 py-2.5" : "px-3.5 py-2.5"
                  }`}
                aria-label={effectiveCollapsed ? "Expand admin sidebar" : "Collapse admin sidebar"}
              >
                {effectiveCollapsed ? (
                  <PanelLeft size={18} className="shrink-0 text-slate-500" />
                ) : (
                  <>
                    <PanelLeftClose size={18} className="shrink-0 text-slate-500" />
                    <span className="truncate">Collapse Sidebar</span>
                  </>
                )}
              </button>
              {effectiveCollapsed && (
                <div
                  role="tooltip"
                  className="hidden lg:block absolute left-full ml-3 top-1/2 -translate-y-1/2 py-1.5 px-3 bg-slate-900 border border-slate-700 text-white text-xs font-semibold rounded-xl shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50"
                >
                  Expand Sidebar
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 transition-all duration-300 ease-in-out sticky top-0 h-screen z-40 ${isCollapsed ? "w-18" : "w-64"
          }`}
      >
        {renderContent(false)}
      </aside>

      {/* Mobile Off-Canvas Drawer (< lg) */}
      <div
        className={`lg:hidden fixed inset-0 z-50 transition-visibility duration-300 ${mobileOpen ? "visible" : "invisible pointer-events-none"
          }`}
      >
        {/* Backdrop Overlay */}
        <div
          className={`fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-300 ${mobileOpen ? "opacity-100" : "opacity-0"
            }`}
          onClick={onCloseMobile}
          aria-hidden="true"
        />

        {/* Drawer Panel */}
        <div
          className={`fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-2xl transform transition-transform duration-300 ease-out z-50 ${mobileOpen ? "translate-x-0" : "-translate-x-full"
            }`}
          role="dialog"
          aria-modal="true"
          aria-label="Admin Navigation Menu"
        >
          {renderContent(true)}
        </div>
      </div>
    </>
  );
}
