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
  MessageCircle,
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
  {
    id: "whatsapp-alerts",
    label: "WhatsApp Alerts",
    href: "/admin?tab=whatsapp-alerts",
    icon: MessageCircle,
    isTab: true,
    tabKey: "whatsapp-alerts",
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
      <div className="flex flex-col h-full bg-surface-primary text-text-primary select-none border-r border-border-default shadow-2xs">
        {/* Brand Header */}
        <div
          className={`flex items-center justify-between border-b border-border-subtle bg-surface-header transition-all ${effectiveCollapsed ? "px-2 py-4 justify-center" : "px-4 py-4"
            }`}
        >
          <Link
            href="/admin"
            className="flex items-center gap-3 group focus-visible:outline-2 focus-visible:outline-focus-ring rounded-xl p-1 transition-transform hover:scale-[1.01]"
          >
            <div className="relative w-9 h-9 rounded-xl bg-surface-primary border border-border-default shadow-xs flex items-center justify-center p-1 shrink-0 overflow-hidden">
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
                <span className="font-outfit font-black text-base tracking-tight text-text-primary leading-none">
                  Gorkha<span className="text-text-accent">cart</span>
                </span>
                <span className="text-[10px] font-bold tracking-wider text-text-info uppercase mt-0.5">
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
              className="p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-secondary transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center focus-visible:outline-2 focus-visible:outline-focus-ring"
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
              <p className="text-[10px] font-extrabold text-text-muted uppercase tracking-widest">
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
                  className={`w-full flex items-center gap-3 rounded-xl transition-all min-h-[44px] text-xs font-semibold focus-visible:outline-2 focus-visible:outline-focus-ring ${effectiveCollapsed ? "justify-center px-0 py-2.5" : "px-3.5 py-2.5"
                    } ${active
                      ? "bg-surface-info-soft text-text-info font-bold border-l-4 border-accent-primary shadow-2xs"
                      : "text-text-secondary hover:bg-surface-secondary hover:text-text-primary"
                    }`}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon
                    size={18}
                    className={`shrink-0 transition-transform ${active ? "text-text-info scale-105" : "text-text-muted group-hover:text-text-primary"
                      }`}
                  />
                  {!effectiveCollapsed && (
                    <span className="truncate flex-1 text-left">{item.label}</span>
                  )}
                  {!effectiveCollapsed && item.badge && (
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider ${active
                        ? "bg-accent-info text-text-inverse shadow-2xs"
                        : "bg-surface-success-soft text-text-success border border-border-default"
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
                    className="hidden lg:block absolute left-full ml-3 top-1/2 -translate-y-1/2 py-1.5 px-3 bg-surface-elevated border border-border-default text-text-primary text-xs font-semibold rounded-xl shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{item.label}</span>
                      {item.badge && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-surface-success-soft text-text-success font-bold">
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
        <div className="p-2.5 border-t border-border-subtle bg-surface-secondary space-y-1">
          {/* Return to Storefront */}
          <div className="relative group">
            <Link
              href="/"
              className={`w-full flex items-center gap-3 rounded-xl transition-colors min-h-[44px] text-xs font-semibold text-text-secondary hover:bg-surface-elevated hover:text-text-info hover:shadow-2xs border border-transparent hover:border-border-default focus-visible:outline-2 focus-visible:outline-focus-ring ${effectiveCollapsed ? "justify-center px-0 py-2.5" : "px-3.5 py-2.5"
                }`}
            >
              <ExternalLink size={17} className="shrink-0 text-text-muted group-hover:text-text-info" />
              {!effectiveCollapsed && <span className="truncate">Storefront View</span>}
            </Link>
            {effectiveCollapsed && (
              <div
                role="tooltip"
                className="hidden lg:block absolute left-full ml-3 top-1/2 -translate-y-1/2 py-1.5 px-3 bg-surface-elevated border border-border-default text-text-primary text-xs font-semibold rounded-xl shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50"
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
                className={`w-full flex items-center gap-3 rounded-xl transition-colors min-h-[44px] text-xs font-semibold text-text-secondary hover:bg-surface-elevated hover:text-text-primary hover:shadow-2xs border border-transparent hover:border-border-default focus-visible:outline-2 focus-visible:outline-focus-ring ${effectiveCollapsed ? "justify-center px-0 py-2.5" : "px-3.5 py-2.5"
                  }`}
                aria-label={effectiveCollapsed ? "Expand admin sidebar" : "Collapse admin sidebar"}
              >
                {effectiveCollapsed ? (
                  <PanelLeft size={18} className="shrink-0 text-text-secondary" />
                ) : (
                  <>
                    <PanelLeftClose size={18} className="shrink-0 text-text-secondary" />
                    <span className="truncate">Collapse Sidebar</span>
                  </>
                )}
              </button>
              {effectiveCollapsed && (
                <div
                  role="tooltip"
                  className="hidden lg:block absolute left-full ml-3 top-1/2 -translate-y-1/2 py-1.5 px-3 bg-surface-elevated border border-border-default text-text-primary text-xs font-semibold rounded-xl shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50"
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
          className={`fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300 ${mobileOpen ? "opacity-100" : "opacity-0"
            }`}
          onClick={onCloseMobile}
          aria-hidden="true"
        />

        {/* Drawer Panel */}
        <div
          className={`fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-surface-primary shadow-2xl transform transition-transform duration-300 ease-out z-50 ${mobileOpen ? "translate-x-0" : "-translate-x-full"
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
