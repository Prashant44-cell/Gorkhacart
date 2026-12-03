"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Menu,
  Search,
  LogOut,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  Radio,
} from "lucide-react";
import { useAdminAuthStore } from "@/store/adminAuthStore";
import { useCommandPaletteStore } from "@/store/command-palette-store";
import { ThemeSelector } from "@/components/theme/ThemeSelector";
import { AdminLiveOrderAlerts } from "@/components/admin/AdminLiveOrderAlerts";

interface AdminHeaderProps {
  onOpenMobileMenu: () => void;
}

export function AdminHeader({ onOpenMobileMenu }: AdminHeaderProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "overview";

  const { user, logout } = useAdminAuthStore();
  const { open: openCommandPalette } = useCommandPaletteStore();
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    if (typeof navigator !== "undefined") {
      setIsMac(/Mac|iPhone|iPod|iPad/i.test(navigator.platform || ""));
    }
  }, []);

  // Compute breadcrumb title
  const currentTitle = (() => {
    if (pathname.startsWith("/admin/products")) {
      return "Manage Catalog";
    }
    if (pathname.startsWith("/admin/delivery-partners")) {
      return "Delivery Partners Directory";
    }
    switch (currentTab) {
      case "orders":
        return "Orders Management";
      case "inventory":
        return "Inventory Ledger";
      case "delivery-rates":
        return "Delivery Rates & Hub Settings";
      case "whatsapp-alerts":
        return "WhatsApp Order Alerts";
      default:
        return "Orders Management";
    }
  })();

  return (
    <header className="sticky top-0 z-30 bg-surface-header/95 backdrop-blur-md border-b border-border-default px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 transition-all shadow-2xs">
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-elevated border border-transparent hover:border-border-default transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center -ml-2 focus-visible:outline-2 focus-visible:outline-focus-ring"
          aria-label="Open navigation sidebar drawer"
        >
          <Menu size={22} />
        </button>

        <nav aria-label="Admin Breadcrumb" className="flex items-center gap-2 text-xs">
          <Link
            href="/admin"
            className="flex items-center gap-1.5 text-text-secondary hover:text-text-info font-semibold transition-colors hidden sm:inline-flex whitespace-nowrap"
          >
            <ShieldCheck size={14} className="text-text-info" />
            <span>Admin</span>
          </Link>
          <ChevronRight size={13} className="text-text-muted hidden sm:inline shrink-0" />
          <span className="font-semibold text-text-primary truncate whitespace-nowrap text-sm sm:text-xs">
            {currentTitle}
          </span>
        </nav>

        {/* Live Operational Status Indicator */}
        <div className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-success-soft border border-border-default text-text-success text-[11px] font-bold">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="whitespace-nowrap">Store Live 🇳🇵</span>
        </div>
      </div>

      {/* Center/Right: Command Palette Trigger Button & Storefront Switcher */}
      <div className="flex items-center gap-2 sm:gap-3">
        <AdminLiveOrderAlerts />
        <ThemeSelector />
        <button
          type="button"
          onClick={openCommandPalette}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface-primary hover:bg-surface-elevated border border-border-default hover:border-accent-info text-text-secondary hover:text-text-primary transition-all text-xs font-medium shadow-2xs min-h-[44px] focus-visible:outline-2 focus-visible:outline-focus-ring"
          title="Open Global Command Palette (Cmd+K / Ctrl+K)"
          aria-label="Search actions, orders, products, and shortcuts"
        >
          <Search size={15} className="text-text-info" />
          <span className="hidden md:inline text-text-secondary whitespace-nowrap">
            Search commands, catalog, orders...
          </span>
          <span className="md:hidden text-text-secondary">Search...</span>
          <kbd className="inline-flex items-center gap-0.5 px-2 py-0.5 text-[11px] font-bold text-text-primary bg-surface-secondary border border-border-default rounded-md shadow-2xs">
            {isMac ? "⌘" : "Ctrl"}K
          </kbd>
        </button>

        {/* Storefront Link Button */}
        <Link
          href="/"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-text-info bg-surface-primary hover:bg-surface-elevated rounded-xl border border-border-default hover:border-accent-info transition-all shadow-2xs min-h-[44px] focus-visible:outline-2 focus-visible:outline-focus-ring"
          title="Switch to Customer Storefront"
        >
          <ExternalLink size={14} className="text-text-info" />
          <span className="whitespace-nowrap">Storefront</span>
        </Link>

        {/* Admin User Profile Capsule */}
        <div className="flex items-center gap-2 pl-2 border-l border-border-default">
          <div className="w-8 h-8 rounded-full bg-surface-info-soft text-text-info border border-border-default flex items-center justify-center font-semibold text-xs shadow-2xs">
            {user?.name ? user.name.slice(0, 1).toUpperCase() : "A"}
          </div>
          <div className="hidden xl:flex flex-col text-left">
            <span className="text-xs font-semibold text-text-primary leading-tight truncate max-w-[120px]">
              {user?.name || "Store Owner"}
            </span>
            <span className="text-[10px] text-text-info font-medium tracking-wide uppercase">
              {user?.role || "Admin"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => logout().catch(() => { })}
            className="p-2 text-text-muted hover:text-text-danger hover:bg-surface-danger-soft rounded-xl transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center focus-visible:outline-2 focus-visible:outline-focus-ring"
            title="Sign out of Admin Session"
            aria-label="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
