"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AdminSidebar } from "@/components/navigation/AdminSidebar";
import { AdminHeader } from "@/components/navigation/AdminHeader";
import { useAdminAuthStore } from "@/store/adminAuthStore";
import { ShieldAlert, Loader2 } from "lucide-react";
import Link from "next/link";

const COLLAPSED_STORAGE_KEY = "gk_admin_sidebar_collapsed";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, ready } = useAdminAuthStore();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hasHydrated, setHasHydrated] = useState(false);

  // Restore sidebar state from localStorage and refresh admin session
  useEffect(() => {
    void useAdminAuthStore.getState().refresh();
    try {
      const stored = localStorage.getItem(COLLAPSED_STORAGE_KEY);
      if (stored !== null) {
        setIsCollapsed(stored === "true");
      }
    } catch { }
    setHasHydrated(true);
  }, []);

  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLLAPSED_STORAGE_KEY, String(next));
      } catch { }
      return next;
    });
  };

  // Auth Protection Guard
  useEffect(() => {
    if (ready && (!user || user.role !== "admin")) {
      router.push("/admin-login");
    }
  }, [user, ready, router]);

  // Loading state while auth is hydrating (Storefront-matching aesthetic)
  if (!ready) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center text-[#263746] p-4">
        <div className="w-16 h-16 rounded-2xl bg-white border border-[#D6EBFF] shadow-md flex items-center justify-center p-2 mb-4 relative">
          <Image
            src="/icon.png"
            alt="Gorkhacart"
            width={40}
            height={40}
            className="object-contain animate-pulse"
          />
          <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#0284c7] text-white flex items-center justify-center shadow-xs">
            <Loader2 size={12} className="animate-spin" />
          </span>
        </div>
        <p className="text-sm font-bold text-[#263746] tracking-tight">
          Gorkha<span className="text-[#F85606]">cart</span> Operations Portal
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Verifying administrator credentials...
        </p>
      </div>
    );
  }

  // Unauthorized state fallback
  if (ready && (!user || user.role !== "admin")) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-slate-200 p-6 sm:p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto shadow-xs">
            <ShieldAlert size={28} />
          </div>
          <h1 className="text-xl font-black text-[#263746]">
            Admin Access Required
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            You must be signed in with an authorized administrative account to access the Gorkhacart Operations Portal.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
            <Link
              href="/admin-login"
              className="px-5 py-2.5 bg-[#F85606] hover:bg-[#e04e05] text-white rounded-xl text-xs font-bold transition-colors min-h-[44px] flex items-center justify-center shadow-xs"
            >
              Sign In to Admin
            </Link>
            <Link
              href="/"
              className="px-5 py-2.5 bg-[#EAF5FF] hover:bg-[#D6EBFF] text-[#125B96] border border-[#D6EBFF] rounded-xl text-xs font-bold transition-colors min-h-[44px] flex items-center justify-center"
            >
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-row w-full overflow-x-hidden">
      {/* Persistent Left Sidebar */}
      <AdminSidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Main Operations Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <AdminHeader onOpenMobileMenu={() => setMobileOpen(true)} />

        <main className="flex-1 w-full p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
